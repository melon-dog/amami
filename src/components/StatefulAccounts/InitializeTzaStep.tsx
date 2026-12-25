import { Button, Field } from "@amami/components";
import {
  type PreparedTzaAccount,
  decryptPreparedTzaAccountKeys,
  useAsyncActionHandler,
  useSavePreparedTzaAccount,
  useSelectedNetwork,
  useSyncAccountKeyring,
  useValidateMasterPassword,
} from "@amami/state";
import {
  formatTezAmount,
  hexToBytes,
  submitInitAccountOperation,
  waitForViennaOperation,
} from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { FormErrorMessage } from "../FormErrorMessage";
import { PasswordInput } from "../PasswordInput";

type RecoveryStatus = "checking" | "available" | "mismatch" | "none";

export const InitializeTzaStep = ({
  draft,
  minimumMutez,
  balance,
  onAddFunds,
  onSuccess,
}: {
  draft: PreparedTzaAccount;
  minimumMutez: number;
  balance?: number;
  onAddFunds: () => void;
  onSuccess: (outcome: "initialized" | "recovered") => void;
}) => {
  const network = useSelectedNetwork();
  const savePreparedTzaAccount = useSavePreparedTzaAccount();
  const syncAccountKeyring = useSyncAccountKeyring();
  const validateMasterPassword = useValidateMasterPassword();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const [recovery, setRecovery] = useState<RecoveryStatus>("checking");
  const form = useForm<{ password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;
  const isFunded = balance !== undefined && balance >= minimumMutez;

  useEffect(() => {
    let cancelled = false;
    setRecovery("checking");
    syncAccountKeyring(draft.account, network)
      .then(result => {
        if (cancelled) {
          return;
        }
        if (result.status !== "synced") {
          setRecovery("none");
          return;
        }
        const draftKeys = draft.account.keyring?.keys ?? [];
        const matches = draftKeys.every(key =>
          result.keyring.keys.some(
            chainKey =>
              chainKey.name === key.name &&
              chainKey.publicKey === key.publicKey &&
              chainKey.scheme === key.scheme
          )
        );
        setRecovery(matches ? "available" : "mismatch");
      })
      .catch(() => {
        if (!cancelled) {
          setRecovery("none");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [draft.account, network, syncAccountKeyring]);

  const onRecover = () =>
    handleAsyncAction(async () => {
      await savePreparedTzaAccount(draft);
      await syncAccountKeyring(draft.account, network).catch(() => undefined);
      onSuccess("recovered");
    });

  const onInitialize = ({ password }: { password: string }) =>
    handleAsyncAction(async () => {
      const saltHex = draft.account.keyringSalt;
      if (!saltHex) {
        throw new CustomError("The tza draft is missing its salt.");
      }
      await validateMasterPassword?.(password);
      const existing = await syncAccountKeyring(draft.account, network);
      if (existing.status === "synced") {
        const draftKeys = draft.account.keyring?.keys ?? [];
        const matches = draftKeys.every(key =>
          existing.keyring.keys.some(
            chainKey =>
              chainKey.name === key.name &&
              chainKey.publicKey === key.publicKey &&
              chainKey.scheme === key.scheme
          )
        );
        if (!matches) {
          throw new CustomError(
            "This tza address is already initialized with a different keyring."
          );
        }
        await savePreparedTzaAccount(draft);
        await syncAccountKeyring(draft.account, network).catch(() => undefined);
        onSuccess("recovered");
        return;
      }
      const keys = await decryptPreparedTzaAccountKeys(draft, password);
      const toolkit = new TezosToolkit(network.rpcUrl);
      const submitted = await submitInitAccountOperation({
        rpc: toolkit.rpc,
        keys,
        salt: hexToBytes(saltHex),
      });
      await waitForViennaOperation(toolkit.rpc, submitted.opHash);
      await savePreparedTzaAccount(draft);
      await syncAccountKeyring(draft.account, network).catch(() => undefined);
      onSuccess("initialized");
    });

  if (recovery === "checking") {
    return <p className="text-sm text-text-muted">Checking the address…</p>;
  }
  if (recovery === "available") {
    return (
      <div className="flex flex-col gap-4 inline-full">
        <p className="text-sm text-text-muted">
          This address is already initialized on-chain with the saved keyring.
        </p>
        <Button
          className="inline-full"
          data-testid="recover-tza-account"
          onClick={onRecover}
          size="lg"
        >
          Recover account
        </Button>
      </div>
    );
  }
  if (recovery === "mismatch") {
    return (
      <p className="text-sm text-danger-light">
        This address is already initialized with a different keyring. The saved
        draft does not match the on-chain keys.
      </p>
    );
  }

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-4 inline-full"
        onSubmit={handleSubmit(onInitialize)}
      >
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-text-muted">
            Balance:{" "}
            <span className="text-text" data-testid="tza-balance">
              {balance === undefined ? "…" : `${formatTezAmount(balance)} tez`}
            </span>
          </span>
          <span className="text-text-muted">
            Needed:{" "}
            <span
              className="text-text"
              data-testid="tza-minimum-balance"
            >
              {formatTezAmount(minimumMutez)} tez
            </span>
          </span>
        </div>
        {!isFunded && (
          <p className="text-sm text-warning-light" data-testid="tza-not-funded">
            Add at least {formatTezAmount(minimumMutez)} tez to this address
            before initializing it.
          </p>
        )}
        <Field.Root invalid={!!errors.password}>
          <PasswordInput
            data-testid="password"
            inputName="password"
            placeholder="Enter your password to initialize"
          />
          {errors.password && (
            <FormErrorMessage>{errors.password.message}</FormErrorMessage>
          )}
        </Field.Root>
        <Button
          className="inline-full"
          data-testid="initialize-tza-account"
          disabled={!isValid || !isFunded || isLoading}
          loading={isLoading}
          size="lg"
          type="submit"
        >
          Initialize address
        </Button>
        {!isFunded && (
          <Button
            className="inline-full"
            data-testid="add-tza-funds"
            onClick={onAddFunds}
            size="sm"
            variant="tertiary"
          >
            Add funds
          </Button>
        )}
      </form>
    </FormProvider>
  );
};
