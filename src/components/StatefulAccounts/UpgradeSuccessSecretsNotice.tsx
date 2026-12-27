import { Button } from "@amami/components";

/** Nudges the user to keep a written copy of the secrets only this device holds. */
export const UpgradeSuccessSecretsNotice = ({
  onInspect,
}: {
  onInspect: () => void;
}) => (
  <div
    className="mbs-4 rounded-md border border-border bg-surface-raised/60 p-3"
    data-testid="upgrade-success-secrets"
  >
    <p className="m-0 text-sm font-semibold text-text">
      Write down your secrets
    </p>
    <p className="mbs-1 text-xs text-text-muted">
      Your seed phrase, your tz4 account key and this account&apos;s rescue
      key only exist on this device and in your backup. The rescue key cannot
      recover a lost key; it only recovers the account&apos;s funds if the network
      deprecates an insecure signature scheme, and your master password cannot be reset.
    </p>
    <Button
      className="mbs-3"
      data-testid="upgrade-success-inspect-secrets"
      onClick={onInspect}
      size="sm"
      type="button"
      variant="secondary"
    >
      Inspect wallet secrets
    </Button>
  </div>
);
