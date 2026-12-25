import { Button } from "@amami/components";

import { type KeyringSyncStatus } from "./useKeyringSync";

export const KeyringSyncStatusBanners = ({
  syncStatus,
  syncError,
  hasCachedKeyring,
  isReadOnly,
  onRetry,
}: {
  syncStatus: KeyringSyncStatus;
  syncError?: string;
  hasCachedKeyring: boolean;
  isReadOnly: boolean;
  onRetry: () => void;
}) => (
  <>
    {syncStatus === "loading" && (
      <p
        className="text-xs text-text-muted"
        data-testid="keyring-sync-loading"
      >
        Verifying the on-chain keyring…
      </p>
    )}
    {syncStatus === "error" && (
      <div
        className="
          flex items-center justify-between gap-2 rounded-md border
          border-danger/50 bg-surface-raised p-3
        "
        data-testid="keyring-sync-error"
      >
        <p className="m-0 text-xs text-danger-light">
          {syncError ?? "Unable to verify the on-chain keyring."}
        </p>
        <Button
          data-testid="retry-keyring-sync"
          onClick={onRetry}
          size="xs"
          variant="outline"
        >
          Retry
        </Button>
      </div>
    )}
    {syncStatus === "legacy" && (
      <p
        className="text-xs text-text-muted"
        data-testid="keyring-not-stateful"
      >
        This account is not a stateful account on this network.
      </p>
    )}
    {syncStatus === "error" && hasCachedKeyring && (
      <p className="text-xs text-warning-light">
        Showing the last known cached keyring. It cannot be modified until the
        RPC synchronization succeeds.
      </p>
    )}
    {isReadOnly && (
      <p
        className="text-xs text-warning-light"
        data-testid="ledger-keyring-readonly"
      >
        Keyring changes are not available for Ledger accounts.
      </p>
    )}
  </>
);
