import { Button, Field, useDialogCloseGuard } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  generateViennaKeyMaterial,
  useValidateMasterPassword,
} from "@amami/state";
import { truncateMiddle } from "@amami/tezos";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";
import { UpgradeAccountsStepLayout } from "./UpgradeAccountsStepLayout";
import type {
  UpgradeAccountsResults,
  UpgradeStepStatus,
} from "./upgradeAccountsTypes";
import { useUpgradeAccount } from "./useUpgradeAccount";

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const STATUS_TEXT: Record<UpgradeStepStatus, string> = {
  pending: "Pending",
  upgrading: "Upgrading…",
  done: "Upgraded",
  failed: "Failed",
};

const STATUS_CLASS: Record<UpgradeStepStatus, string> = {
  pending: "text-gray-450",
  upgrading: "text-gray-200",
  done: "text-green-light",
  failed: "text-orange-light",
};

export const UpgradeAccountsRunStep = ({
  accounts,
  onComplete,
}: {
  accounts: ImplicitAccount[];
  onComplete: (results: UpgradeAccountsResults) => void;
}) => {
  const upgradeAccount = useUpgradeAccount();
  const validateMasterPassword = useValidateMasterPassword();
  const [statuses, setStatuses] = useState<
    Record<string, { status: UpgradeStepStatus; error?: string }>
  >(() =>
    Object.fromEntries(
      accounts.map(account => [
        account.address.pkh,
        { status: "pending" as const },
      ])
    )
  );
  const [isRunning, setIsRunning] = useState(false);
  const [passwordError, setPasswordError] = useState<string>();
  const setCloseBlocked = useDialogCloseGuard();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { isValid },
  } = form;

  const setStatus = (
    pkh: string,
    status: UpgradeStepStatus,
    error?: string
  ) =>
    setStatuses(current => ({
      ...current,
      [pkh]: { status, ...(error ? { error } : {}) },
    }));

  const run = ({ password }: { password: string }) =>
    void (async () => {
      setIsRunning(true);
      setCloseBlocked(true);
      setPasswordError(undefined);
      try {
        await validateMasterPassword?.(password);
      } catch (error) {
        setPasswordError(errorMessage(error));
        setIsRunning(false);
        setCloseBlocked(false);
        return;
      }
      const results: UpgradeAccountsResults = {};
      for (const account of accounts) {
        const pkh = account.address.pkh;
        setStatus(pkh, "upgrading");
        try {
          const rescueKey = await generateViennaKeyMaterial(
            "rescue_key",
            "slh-dsa-sha2-128s"
          );
          await upgradeAccount({ account, password, rescueKey });
          results[pkh] = { status: "done" };
          setStatus(pkh, "done");
        } catch (error) {
          results[pkh] = { status: "failed", error: errorMessage(error) };
          setStatus(pkh, "failed", errorMessage(error));
        }
      }
      setIsRunning(false);
      setCloseBlocked(false);
      onComplete(results);
    })();

  return (
    <FormProvider {...form}>
      <UpgradeAccountsStepLayout
        footer={
          <>
            <p className="mbe-4 text-sm text-gray-400">
              Enter your wallet password once. Each account is upgraded in its
              own operation, one after another.
            </p>
            <Field.Root invalid={!!passwordError}>
              <PasswordInput
                data-testid="password"
                disabled={isRunning}
                inputName="password"
                placeholder="Enter your password"
              />
              {passwordError && (
                <FormErrorMessage>{passwordError}</FormErrorMessage>
              )}
            </Field.Root>
            <Button
              className="mbs-4 inline-full"
              data-testid="upgrade-accounts-submit"
              disabled={!isValid || isRunning}
              loading={isRunning}
              size="lg"
              type="submit"
            >
              Upgrade selected accounts
            </Button>
          </>
        }
        onSubmit={handleSubmit(run)}
      >
        <div className="flex flex-col gap-4 inline-full">
          <div className="flex flex-col gap-3" data-testid="upgrade-accounts-progress">
            {accounts.map(account => {
              const entry = statuses[account.address.pkh] ?? {
                status: "pending" as const,
              };
              return (
                <div
                  className="
                    flex items-center justify-between gap-3 border-be
                    border-gray-800 pbe-3
                  "
                  data-testid={`upgrade-account-${account.address.pkh}`}
                  key={account.address.pkh}
                >
                  <div className="flex flex-col min-inline-0">
                    <span className="truncate text-sm">{account.label}</span>
                    <span className="font-mono text-xs text-gray-450">
                      {truncateMiddle(account.address.pkh, 13)}
                    </span>
                  </div>
                  <span className={`
                    text-xs
                    ${STATUS_CLASS[entry.status]}
                  `}>
                    {STATUS_TEXT[entry.status]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </UpgradeAccountsStepLayout>
    </FormProvider>
  );
};
