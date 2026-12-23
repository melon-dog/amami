import { Button, useDynamicModalActions } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";

import { UpgradeAccountModal } from "./UpgradeAccountModal";
import { type PendingUpgradeStatus } from "./usePendingUpgrade";

/** Pending upgrade work of an account, shown in the drawer's Actions tab. */
export const UpgradePendingCard = ({
  account,
  status,
}: {
  account: ImplicitAccount;
  status: PendingUpgradeStatus;
}) => {
  const { openWith } = useDynamicModalActions();
  const isRotation = status === "rotate";

  return (
    <div
      className="mbe-4 rounded-lg border border-gray-800 p-3.5"
      data-testid="upgrade-pending-card"
    >
      <div className="mbe-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">
          {isRotation ? "Signing key rotation pending" : "Upgrade pending"}
        </h2>
        <span
          className="
            rounded-md bg-orange/15 px-2 py-0.5 text-xs text-orange-light
          "
          data-testid="upgrade-pending-status"
        >
          Pending
        </span>
      </div>
      <p className="mbs-1 text-sm text-gray-400">
        {isRotation
          ? "Your account is upgraded, but it still signs with a classic key. Rotate it to a post-quantum key to finish the upgrade."
          : "The upgrade was submitted and is waiting for on-chain confirmation. It reconciles automatically when the account syncs."}
      </p>
      {isRotation && (
        <Button
          className="mbs-3 inline-full"
          data-testid="rotate-signing-key"
          onClick={() =>
            void openWith(<UpgradeAccountModal account={account} />, {
              size: "lg",
            })
          }
          size="md"
          type="button"
        >
          Rotate signing key
        </Button>
      )}
    </div>
  );
};
