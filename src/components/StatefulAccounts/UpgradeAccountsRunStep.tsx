import { Button, Checkbox, Field, useDialogCloseGuard } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import {
  generateViennaKeyMaterial,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useSyncAccountKeyring,
  useValidateMasterPassword,
} from "@amami/state";
import {
  formatTezAmount,
  getManagerKey,
  getRpcAccountStates,
  truncateMiddle,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { CheckmarkIcon } from "../../assets/icons";
import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";
import { UpgradeAccountsStepLayout } from "./UpgradeAccountsStepLayout";
import { minimumUpgradeBalanceMutez } from "./upgradeFunding";
import { type RescueKeySource } from "./RescueKeySourceSelector";
import type {
  UpgradeAccountsResults,
  UpgradeStepStatus,
} from "./upgradeAccountsTypes";
import { usePqKeyDerivation } from "./usePqKeyDerivation";
import { type RescueKeyMaterial, useUpgradeAccount } from "./useUpgradeAccount";

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const STATUS_TEXT: Record<UpgradeStepStatus, string> = {
  waiting: "Waiting",
  preparing: "Preparing…",
  ready: "Ready to upgrade",
  upgrading: "Upgrading…",
  done: "Upgraded",
  failed: "Failed",
  partial: "Key pending",
};

const STATUS_CLASS: Record<UpgradeStepStatus, string> = {
  waiting: "text-gray-450",
  preparing: "text-gray-400",
  ready: "text-gray-300",
  upgrading: "text-gray-200",
  done: "text-green-light",
  failed: "text-orange-light",
  partial: "text-orange-light",
};

type PreparedUpgrade = {
  account: ImplicitAccount;
  /** Absent for already stateful accounts, which only rotate their default. */
  rescueKey?: Awaited<ReturnType<typeof generateViennaKeyMaterial>>;
  balance: number;
  minimumMutez: number;
  rotateOnly: boolean;
};

/** Lets React paint the loading state before the next CPU-heavy key generation. */
const yieldToUi = () =>
  new Promise<void>(resolve => {
    setTimeout(resolve, 0);
  });

export const UpgradeAccountsRunStep = ({
  accounts,
  onComplete,
  rescueKeySource,
  sharedRescueKey,
  sharedRescueKeyRef,
}: {
  accounts: ImplicitAccount[];
  onComplete: (results: UpgradeAccountsResults) => void;
  rescueKeySource: RescueKeySource;
  sharedRescueKey?: RescueKeyMaterial;
  sharedRescueKeyRef: { current: RescueKeyMaterial | undefined };
}) => {
  const reuseRescueKey = rescueKeySource !== "seed";
  const network = useSelectedNetwork();
  const upgradeAccount = useUpgradeAccount();
  const syncAccountKeyring = useSyncAccountKeyring();
  const validateMasterPassword = useValidateMasterPassword();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const rescueKeyDerivation = usePqKeyDerivation();
  const [prepared, setPrepared] = useState<PreparedUpgrade[]>();
  const [prepareError, setPrepareError] = useState<string>();
  const [statuses, setStatuses] = useState<
    Record<string, { status: UpgradeStepStatus; error?: string }>
  >(() =>
    Object.fromEntries(
      accounts.map(account => [
        account.address.pkh,
        { status: "waiting" as const },
      ])
    )
  );
  const [isRunning, setIsRunning] = useState(false);
  const [passwordError, setPasswordError] = useState<string>();
  const [randomTz5Accepted, setRandomTz5Accepted] = useState(false);
  const hasSeedlessAccounts = accounts.some(
    account => account.type !== "mnemonic"
  );
  const setCloseBlocked = useDialogCloseGuard();
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { isValid },
  } = form;

  useEffect(() => {
    const state: { cancelled: boolean } = { cancelled: false };
    setPrepared(undefined);
    setPrepareError(undefined);
    const prepareAccount = async (
      account: ImplicitAccount
    ): Promise<PreparedUpgrade> => {
      const synced = await syncAccountKeyring(account, network).catch(
        () => undefined
      );
      const rotateOnly = synced?.status === "synced";
      let rescueKey = rotateOnly
        ? undefined
        : reuseRescueKey
          ? (sharedRescueKeyRef.current ?? sharedRescueKey)
          : undefined;
      if (!rotateOnly && !rescueKey) {
        rescueKey = await generateViennaKeyMaterial(
          "rescue_key",
          "slh-dsa-sha2-128s"
        );
        if (reuseRescueKey) {
          sharedRescueKeyRef.current = rescueKey;
        }
      }
      if (rotateOnly) {
        const [states] = await Promise.all([
          getRpcAccountStates([account.address.pkh], network),
        ]);
        return {
          account,
          balance: states[0].balance,
          minimumMutez: minimumUpgradeBalanceMutez({
            account,
            needsReveal: false,
            mode: "rotate",
          }),
          rotateOnly: true,
        };
      }
      const [states, managerKey] = await Promise.all([
        getRpcAccountStates([account.address.pkh], network),
        getManagerKey(account.address.pkh, network),
      ]);
      return {
        account,
        rescueKey,
        balance: states[0].balance,
        minimumMutez: minimumUpgradeBalanceMutez({
          account,
          rescuePublicKey: rescueKey!.publicKey,
          needsReveal: managerKey === undefined,
        }),
        rotateOnly: false,
      };
    };

    void (async () => {
      const items: PreparedUpgrade[] = [];
      for (const account of accounts) {
        if (state.cancelled) {
          return;
        }
        await yieldToUi();
        const pkh = account.address.pkh;
        setStatuses(current => ({
          ...current,
          [pkh]: { status: "preparing" },
        }));
        try {
          items.push(await prepareAccount(account));
          setStatuses(current => ({ ...current, [pkh]: { status: "ready" } }));
        } catch (error) {
          setStatuses(current => ({
            ...current,
            [pkh]: { status: "failed", error: errorMessage(error) },
          }));
          throw error;
        }
      }
      if (!state.cancelled) {
        setPrepared(items);
      }
    })().catch(error => {
      if (!state.cancelled) {
        setPrepareError(errorMessage(error));
      }
    });
    return () => {
      state.cancelled = true;
    };
  }, [
    accounts,
    network,
    reuseRescueKey,
    sharedRescueKey,
    sharedRescueKeyRef,
    syncAccountKeyring,
  ]);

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
      if (!prepared) {
        return;
      }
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
      for (const { account, rescueKey, rotateOnly } of prepared) {
        const pkh = account.address.pkh;
        setStatus(pkh, "upgrading");
        try {
          if (!rotateOnly && !reuseRescueKey && account.type !== "mnemonic") {
            throw new CustomError(
              "This address has no seed phrase: choose Random or Specific as the rescue key source."
            );
          }
          const effectiveRescueKey = rotateOnly
            ? undefined
            : !reuseRescueKey && account.type === "mnemonic"
              ? rescueKeyDerivation.deriveNextRescueKey({
                mnemonic: await getDecryptedMnemonic(account, password),
                seedFingerPrint: account.seedFingerPrint,
                pkh,
              })
              : rescueKey;
          const tz5Key =
            account.type === "mnemonic"
              ? rescueKeyDerivation.deriveNextKeyringKey({
                mnemonic: await getDecryptedMnemonic(account, password),
                seedFingerPrint: account.seedFingerPrint,
                pkh,
                scheme: "ml-dsa-44",
              })
              : await generateViennaKeyMaterial("default", "ml-dsa-44");
          const upgraded = await upgradeAccount({
            account,
            password,
            rescueKey: effectiveRescueKey,
            tz5Key,
          });
          if (upgraded.rotation === "failed") {
            results[pkh] = { status: "partial", error: upgraded.error };
            setStatus(pkh, "partial", upgraded.error);
          } else {
            results[pkh] = { status: "done" };
            setStatus(pkh, "done");
          }
        } catch (error) {
          results[pkh] = { status: "failed", error: errorMessage(error) };
          setStatus(pkh, "failed", errorMessage(error));
        }
      }
      setIsRunning(false);
      setCloseBlocked(false);
      onComplete(results);
    })();

  const isPreparing = prepared === undefined && !prepareError;

  return (
    <FormProvider {...form}>
      <UpgradeAccountsStepLayout
        footer={
          <>
            <p className="mbe-2 text-sm text-gray-400">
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
            {hasSeedlessAccounts && (
              <Checkbox.Root
                checked={randomTz5Accepted}
                className="mbs-4 items-start text-sm text-gray-300"
                data-testid="random-tz5-checkbox"
                onCheckedChange={({ checked }) => setRandomTz5Accepted(checked)}
              >
                <Checkbox.Control className="mbs-1">
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label
                  className="text-gray-300"
                  data-testid="batch-random-tz5-option"
                >
                  Some accounts have no seed phrase. Their tz5 default key will
                  be random and cannot be recovered from a seed; download a
                  backup afterwards.
                </Checkbox.Label>
              </Checkbox.Root>
            )}
            <Button
              className="mbs-4 inline-full"
              data-testid="upgrade-accounts-submit"
              disabled={
                !isValid ||
                isRunning ||
                !prepared ||
                (hasSeedlessAccounts && !randomTz5Accepted)
              }
              loading={isRunning || isPreparing}
              loadingText={isPreparing ? "Preparing…" : undefined}
              size="lg"
              type="submit"
            >
              Upgrade selected accounts
            </Button>
          </>
        }
        onSubmit={handleSubmit(run)}
      >
        <div className="flex flex-col gap-3" data-testid="upgrade-accounts-progress">
          {accounts.map(account => {
            const entry = statuses[account.address.pkh] ?? {
              status: "waiting" as const,
            };
            const item = prepared?.find(
              candidate => candidate.account.address.pkh === account.address.pkh
            );
            const shortfall = item
              ? Math.max(0, item.minimumMutez - item.balance)
              : 0;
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
                  {shortfall > 0 && (
                    <span
                      className="text-xs text-orange-light"
                      data-testid={`upgrade-account-shortfall-${account.address.pkh}`}
                    >
                      Needs {formatTezAmount(shortfall)} tez more.
                    </span>
                  )}
                  {entry.error && (
                    <span
                      className="text-xs text-orange-light"
                      data-testid={`upgrade-account-error-${account.address.pkh}`}
                    >
                      {entry.error}
                    </span>
                  )}
                </div>
                <span className={`
                  flex items-center gap-1.5 text-xs
                  ${STATUS_CLASS[entry.status]}
                `}>
                  {STATUS_TEXT[entry.status]}
                  {entry.status === "done" && (
                    <CheckmarkIcon
                      className="block-3.5 inline-3.5"
                      data-testid="upgrade-account-done-check"
                    />
                  )}
                </span>
              </div>
            );
          })}
        </div>
        {prepareError && (
          <p className="mbs-4 text-xs text-orange-light">
            Could not prepare the upgrades: {prepareError}
          </p>
        )}
      </UpgradeAccountsStepLayout>
    </FormProvider>
  );
};
