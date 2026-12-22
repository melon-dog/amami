import { Button, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import {
  usePendingTzaAccount,
  useRemovePendingTzaAccount,
  useSelectedNetwork,
} from "@amami/state";
import { minimumTzaInitBalanceMutez } from "@amami/tezos";
import { useMemo, useState } from "react";

import { ConfirmationModal } from "../ConfirmationModal";
import { FundTzaStep } from "./FundTzaStep";
import { InitializeTzaStep } from "./InitializeTzaStep";
import { PendingTzaKeyRecovery } from "./PendingTzaKeyRecovery";
import { useTzaBalance } from "./useTzaBalance";

/**
 * Pending `tza` account panel: fund the counterfactual address, run
 * `Init_account`, recover an already initialized address or discard it while
 * it holds no funds.
 */
export const PendingTzaInitialization = ({
  account,
  onClose,
}: {
  account: Account;
  onClose?: () => void;
}) => {
  const network = useSelectedNetwork();
  const pending = usePendingTzaAccount(account.address.pkh);
  const removePendingAccount = useRemovePendingTzaAccount();
  const { openWith } = useDynamicModalActions();
  const [preferFund, setPreferFund] = useState(false);
  const { balance, error, isLoading, refresh } = useTzaBalance(
    account.address.pkh,
    network
  );
  const minimumMutez = useMemo(
    () =>
      pending?.account.keyring
        ? minimumTzaInitBalanceMutez({
          keys: pending.account.keyring.keys.map(({ name, publicKey }) => ({
            name,
            publicKey,
          })),
        })
        : undefined,
    [pending]
  );

  const onDiscard = () => {
    if (!pending) {
      return;
    }
    void openWith(
      <ConfirmationModal
        buttonLabel="Discard"
        description="The pending tza account and its local keys will be removed. This cannot be undone."
        onSubmit={() => {
          void removePendingAccount(pending.account);
          onClose?.();
        }}
        title="Discard pending account"
      />
    );
  };

  if (!pending) {
    return (
      <p className="text-sm text-orange-light" data-testid="pending-tza-missing">
        This pending account does not belong to the selected network.
      </p>
    );
  }

  if (minimumMutez === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-orange-light" data-testid="pending-tza-missing">
          The local keyring of this pending account is missing. Restore it from
          its seed phrase.
        </p>
        <PendingTzaKeyRecovery account={pending.account} />
        {balance === 0 && (
          <Button onClick={onDiscard} size="sm" variant="tertiary">
            Discard pending account
          </Button>
        )}
      </div>
    );
  }

  const canInitialize = balance !== undefined && balance >= minimumMutez;

  if (!canInitialize || preferFund) {
    return (
      <FundTzaStep
        balance={balance}
        balanceError={error}
        isBalanceLoading={isLoading}
        minimumMutez={minimumMutez}
        onContinue={() => setPreferFund(false)}
        onDiscard={onDiscard}
        onRefreshBalance={refresh}
        tzaPkh={account.address.pkh}
      />
    );
  }

  if (!pending.prepared) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-orange-light" data-testid="pending-tza-missing">
          The encrypted key material for this pending account is missing.
        </p>
        <PendingTzaKeyRecovery account={pending.account} />
      </div>
    );
  }

  return (
    <InitializeTzaStep
      balance={balance}
      draft={pending.prepared}
      minimumMutez={minimumMutez}
      onAddFunds={() => setPreferFund(true)}
      onClose={() => undefined}
    />
  );
};
