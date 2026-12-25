import { Button, useDynamicModalActions } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";

import { UpgradeAccountModal } from "./UpgradeAccountModal";
import { type UpgradeState } from "./useUpgradeState";

const COPY: Record<
  UpgradeState,
  { title: string; chip: string; description: string; cta?: string }
> = {
  available: {
    title: "Insecure signing key",
    chip: "Action needed",
    description:
      "This account still signs with a classic key that is not post-quantum. Upgrade it to keep your address with a post-quantum keyring.",
    cta: "Upgrade account",
  },
  rotate: {
    title: "Signing key rotation pending",
    chip: "Pending",
    description:
      "Your account is upgraded, but it still signs with a classic key. Rotate it to a post-quantum key to finish the upgrade.",
    cta: "Rotate signing key",
  },
  submitted: {
    title: "Upgrade pending",
    chip: "Pending",
    description:
      "The upgrade was submitted and is waiting for on-chain confirmation. It reconciles automatically when the account syncs.",
  },
};

/** Upgrade work of an account, shown in the drawer's Actions tab. */
export const UpgradePendingCard = ({
  account,
  status,
}: {
  account: ImplicitAccount;
  status: UpgradeState;
}) => {
  const { openWith } = useDynamicModalActions();
  const { title, chip, description, cta } = COPY[status];

  return (
    <div
      className="mbe-4 rounded-lg p-3.5"
      data-testid="upgrade-pending-card"
    >
      <div className="mbe-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span
          className="
            rounded-md bg-warning/15 px-2 py-0.5 text-xs text-warning-light
          "
          data-testid="upgrade-pending-status"
        >
          {chip}
        </span>
      </div>
      <p className="mbs-1 text-sm text-text-muted">{description}</p>
      {cta && (
        <Button
          className="mbs-3 inline-full"
          data-testid="upgrade-pending-cta"
          onClick={() =>
            void openWith(<UpgradeAccountModal account={account} />, {
              size: "lg",
            })
          }
          size="md"
          type="button"
        >
          {cta}
        </Button>
      )}
    </div>
  );
};
