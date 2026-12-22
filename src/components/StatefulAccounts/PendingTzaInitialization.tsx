import { Button, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import {
  useIsTzaInitializedAnywhere,
  usePendingTzaAccount,
  useRemovePendingTzaAccount,
  useSelectedNetwork,
} from "@amami/state";
import { minimumTzaInitBalanceMutez } from "@amami/tezos";
import { useMemo } from "react";

import { InitializeTzaAccountModal } from "./InitializeTzaAccountModal";
import { PendingTzaKeyRecovery } from "./PendingTzaKeyRecovery";
import { useTzaBalance } from "./useTzaBalance";

/**
 * Pending tab card of a `tza` account waiting for `Init_account`: it shows the
 * state and opens the funding/initialization wizard.
 */
export const PendingTzaInitialization = ({ account }: { account: Account }) => {
  const network = useSelectedNetwork();
  const pending = usePendingTzaAccount(account.address.pkh);
  const removePendingAccount = useRemovePendingTzaAccount();
  const initializedAnywhere = useIsTzaInitializedAnywhere(account.address.pkh);
  const { openWith } = useDynamicModalActions();
  const { balance } = useTzaBalance(account.address.pkh, network);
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

  if (!pending) {
    return null;
  }
  const canInitialize =
    pending.prepared !== undefined && minimumMutez !== undefined;
  const isReady =
    canInitialize && balance !== undefined && balance >= minimumMutez;
  const status = !canInitialize
    ? "Keys missing"
    : isReady
      ? "Ready to initialize"
      : "Needs funding";

  return (
    <div
      className="mbe-4 rounded-lg p-3.5"
      data-testid="pending-tza-card"
    >
      <div className="mbe-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Account needs initialization</h2>
        <span
          className="
            rounded-md bg-orange/15 px-2 py-0.5 text-xs text-orange-light
          "
          data-testid="pending-tza-status"
        >
          {status}
        </span>
      </div>
      <p className="mbs-1 text-sm text-gray-400">
        This account is saved locally but cannot send until it is initialized
        on-chain.
      </p>
      {canInitialize ? (
        <Button
          className="mbs-3 inline-full"
          data-testid="open-initialize-tza"
          onClick={() =>
            void openWith(
              <InitializeTzaAccountModal account={pending.account} />,
              { size: "md" }
            )
          }
          size="md"
          type="button"
        >
          Initialize
        </Button>
      ) : (
        <div className="mbs-3 flex flex-col gap-3">
          <PendingTzaKeyRecovery account={pending.account} />
          {balance === 0 && !initializedAnywhere && (
            <Button
              onClick={() => void removePendingAccount(pending.account)}
              size="sm"
              variant="tertiary"
            >
              Discard pending account
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
