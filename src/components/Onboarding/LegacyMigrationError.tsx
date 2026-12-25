import { Button } from "@amami/components";

import { WarningIcon } from "../../assets/icons";

export const LegacyMigrationError = ({ onRetry }: { onRetry: () => void }) => (
  <div
    className="
      flex flex-col items-center gap-2 rounded-lg border border-border
      bg-surface p-4 text-center max-inline-165
    "
    data-testid="legacy-migration-error"
  >
    <WarningIcon className="block-8 inline-8" />
    <p className="text-sm font-semibold">We couldn't migrate your previous wallet.</p>
    <p className="text-sm text-text-muted">Your existing data has not been changed.</p>
    <div className="flex items-center gap-3">
      <Button onClick={onRetry} size="sm">
        Retry
      </Button>
      <a
        className="
          text-sm text-primary
          hover:text-primary-light
        "
        href="mailto:JackTezos@proton.me?subject=Amami legacy wallet migration"
      >
        Contact support
      </a>
    </div>
  </div>
);
