import { Button, Dialog, cn } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import {
  PqScanProgress,
  RecoveryProgress,
} from "../../../components/StatefulAccounts/PqScanProgress";
import { useHasOverflowY } from "../../../hooks/useHasOverflowY";
import { useWalletSecrets } from "./useWalletSecrets";
import { WalletSecretsList } from "./WalletSecretsList";
import { useSeedKeyScan } from "./useSeedKeyScan";

export const WalletSecretsUnlockedBody = ({ password }: { password: string }) => {
  const liveEntries = useWalletSecrets();
  const network = useSelectedNetwork();
  const {
    entries,
    hasSeeds,
    isScanAll,
    progress,
    recoveryProgress,
    scanSummary,
    seedCount,
    seedIndex,
    startScan,
  } = useSeedKeyScan({ liveEntries, password });
  const { hasOverflow, setNode } = useHasOverflowY<HTMLDivElement>(entries);

  return (
    <Dialog.Body className="
      mbs-6 flex flex-1 flex-col overflow-hidden ps-5 pe-6 min-block-0
    ">
      <div
        className={cn(
          `
            flex-1 overflow-x-hidden overflow-y-auto pbe-4 ease-out min-block-0
            motion-safe:transition-[padding-inline-end] motion-safe:duration-150
          `,
          hasOverflow && "ps-2 pe-4"
        )}
        data-testid="wallet-secrets-scroll"
        ref={setNode}
      >
        <WalletSecretsList entries={entries} password={password} />
      </div>
      <div
        className="flex shrink-0 flex-col gap-3 pbs-4"
        data-testid="wallet-secrets-scan-section"
      >
        <p className="
          m-0 text-xs font-semibold tracking-widest text-text-subtle uppercase
        ">
          Seed key scan on {network.name}
        </p>
        {isScanAll ? (
          <>
            {recoveryProgress ? (
              <RecoveryProgress progress={recoveryProgress} />
            ) : (
              <PqScanProgress progress={progress} />
            )}
            <p
              className="m-0 font-mono text-xs text-text-subtle"
              data-testid="wallet-secrets-scan-seed"
            >
              Seed {(seedIndex ?? 0) + 1} of {seedCount}
            </p>
          </>
        ) : (
          <>
            {scanSummary && (
              <p
                className="m-0 text-xs text-text-muted"
                data-testid="wallet-secrets-scan-summary"
              >
                {scanSummary}
              </p>
            )}
            <Button
              data-testid="wallet-secrets-scan"
              disabled={!hasSeeds}
              onClick={() => void startScan()}
              size="sm"
              type="button"
              variant="outline"
            >
              Scan keys from seed
            </Button>
          </>
        )}
      </div>
    </Dialog.Body>
  );
};
