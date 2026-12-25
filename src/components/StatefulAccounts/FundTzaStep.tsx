import { errorMessage } from "@amami/utils";
import { Button, Field } from "@amami/components";
import {
  type EstimatedAccountOperations,
  type TezTransfer,
  executeOperations,
  makeAccountOperations,
} from "@amami/core";
import {
  useCurrentAccount,
  useGetAccountBalance,
  useGetImplicitAccountSafe,
  useSelectedNetwork,
  useVisibleImplicitAccounts,
} from "@amami/state";
import {
  DEFAULT_TZA_INIT_COST_PER_BYTE,
  formatTezAmount,
  waitForViennaOperation,
} from "@amami/tezos";
import { type TezosToolkit } from "@taquito/taquito";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import { useEstimateAccountOperations } from "../../hooks/useEstimateAccountOperations";
import { AddressAutocomplete } from "../AddressAutocomplete";
import { CopyableText } from "../CopyableText";
import { SignButton } from "../SendFlow/SignButton";

export const FundTzaStep = ({
  tzaPkh,
  minimumMutez,
  balance,
  isBalanceLoading,
  balanceError,
  onRefreshBalance,
  onContinue,
}: {
  tzaPkh: string;
  minimumMutez: number;
  balance?: number;
  isBalanceLoading: boolean;
  balanceError?: string;
  onRefreshBalance: () => Promise<void>;
  onContinue: () => void;
}) => {
  const network = useSelectedNetwork();
  const accounts = useVisibleImplicitAccounts();
  // With no other owned account the address can only be funded externally.
  const canFundFromWallet = accounts.length > 0;
  const currentAccount = useCurrentAccount();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const getBalance = useGetAccountBalance();
  const estimateOperations = useEstimateAccountOperations();
  const form = useForm<{ sender: string }>({
    mode: "onTouched",
    defaultValues: {
      sender:
        currentAccount?.address.pkh ??
        (accounts.length > 0 ? accounts[0].address.pkh : ""),
    },
  });
  const senderPkh = useWatch({ control: form.control, name: "sender" });
  const sender = senderPkh ? getImplicitAccount(senderPkh) : undefined;
  const senderOptions = useMemo(
    () =>
      accounts.map(account => ({
        name: account.label,
        pkh: account.address.pkh,
      })),
    [accounts]
  );
  const [estimated, setEstimated] = useState<EstimatedAccountOperations>();
  const [estimateError, setEstimateError] = useState<string>();
  const missingMutez = Math.max(0, minimumMutez - (balance ?? 0));

  const operations = useMemo(() => {
    if (!sender) {
      return undefined;
    }
    const transfer: TezTransfer = {
      type: "tez",
      amount: String(missingMutez),
      recipient: { type: "implicit", pkh: tzaPkh },
    };
    return makeAccountOperations(sender, sender, [transfer]);
  }, [sender, missingMutez, tzaPkh]);

  useEffect(() => {
    let cancelled = false;
    setEstimated(undefined);
    setEstimateError(undefined);
    if (!operations) {
      return;
    }
    estimateOperations(operations, network)
      .then(result => {
        if (!cancelled) {
          setEstimated(result);
        }
      })
      .catch(error => {
        if (!cancelled) {
          setEstimateError(
            errorMessage(error)
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [operations, estimateOperations, network]);

  const senderBalance = sender
    ? Number(getBalance(sender.address.pkh))
    : NaN;
  const fundingFee =
    estimated?.estimates.reduce((total, estimate) => total + estimate.fee, 0) ??
    0;
  const fundingStorageBurn =
    (estimated?.estimates.reduce(
      (total, estimate) => total + estimate.storageLimit,
      0
    ) ?? 0) * DEFAULT_TZA_INIT_COST_PER_BYTE;
  const hasEnoughBalance =
    !Number.isFinite(senderBalance) ||
    senderBalance >= missingMutez + fundingFee + fundingStorageBurn;
  const isFunded = balance !== undefined && balance >= minimumMutez;

  const onSubmit = async (toolkit: TezosToolkit) => {
    if (!estimated) {
      return;
    }
    const operation = await executeOperations(estimated, toolkit);
    await waitForViennaOperation(toolkit.rpc, operation.opHash);
    await onRefreshBalance();
    return operation;
  };

  return (
    <div className="flex flex-col gap-4 inline-full">
      <div>
        <p className="mbe-1 text-xs text-text-subtle">Counterfactual tza address</p>
        <div
          className="
            rounded-md border border-border-strong bg-surface-raised p-3
          "
          data-testid="tza-address"
        >
          <CopyableText
            className="inline-full"
            displayText={tzaPkh}
            copyValue={tzaPkh}
            copyAriaLabel="Copy tza address"
            textClassName="flex-1 truncate font-mono text-xs min-inline-0"
            title={tzaPkh}
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-text-muted">
          Balance:{" "}
          <span className="text-text" data-testid="tza-balance">
            {balance === undefined ? "…" : `${formatTezAmount(balance)} tez`}
          </span>
        </span>
        <span className="text-text-muted">
          Needed to initialize:{" "}
          <span
            className="text-text"
            data-testid="tza-minimum-balance"
          >
            {formatTezAmount(minimumMutez)} tez
          </span>
        </span>
      </div>
      {balanceError && (
        <p className="text-xs text-danger-light" data-testid="tza-balance-error">
          Could not read the balance: {balanceError}
        </p>
      )}
      {isFunded ? (
        <p className="text-sm text-success-light" data-testid="tza-funded">
          The address has enough funds to initialize.
        </p>
      ) : (
        <>
          {canFundFromWallet ? (
            <>
              <p className="text-sm text-text-muted">
                Send tez to the address above from one of your accounts, or fund
                it externally and check the balance again.
              </p>
              <p className="text-xs text-text-subtle" data-testid="tza-funding-amount">
                You will send {formatTezAmount(missingMutez)} tez.
              </p>
              <FormProvider {...form}>
                <form
                  className="flex flex-col gap-4 inline-full"
                  onSubmit={event => event.preventDefault()}
                >
                  <Field.Root>
                    <AddressAutocomplete
                      allowUnknown={false}
                      contacts={senderOptions}
                      inputName="sender"
                      label="From"
                      labelSize="sm"
                    />
                  </Field.Root>
                  {estimateError && (
                    <p className="text-xs text-danger-light">
                      Could not estimate the transfer: {estimateError}
                    </p>
                  )}
                  {!hasEnoughBalance && (
                    <p className="text-xs text-warning-light" data-testid="tza-insufficient-funds">
                      The selected account does not have enough tez for the
                      transfer and its fee.
                    </p>
                  )}
                  {sender && (
                    <SignButton
                      isDisabled={!estimated || !!estimateError || !hasEnoughBalance}
                      network={network}
                      onSubmit={onSubmit}
                      signer={sender}
                      text="Send funding"
                    />
                  )}
                </form>
              </FormProvider>
            </>
          ) : (
            <p className="text-sm text-text-muted" data-testid="tza-external-funding">
              No other account in this wallet can fund it. Send tez to the
              address above from another wallet, then check the balance.
            </p>
          )}
        </>
      )}
      <div className="flex items-center gap-2">
        {isFunded && (
          <Button
            className="inline-full"
            data-testid="continue-tza-initialize"
            onClick={onContinue}
            size="lg"
          >
            Continue
          </Button>
        )}
        {!isFunded && (
          <Button
            className="inline-full"
            data-testid="refresh-tza-balance"
            disabled={isBalanceLoading}
            loading={isBalanceLoading}
            onClick={() => void onRefreshBalance()}
            size="lg"
            variant="outline"
          >
            Check balance
          </Button>
        )}
      </div>
    </div>
  );
};
