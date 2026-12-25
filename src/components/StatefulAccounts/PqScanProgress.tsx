import { truncateMiddle } from "@amami/tezos";

import { type PqScanProgress as PqScanProgressState } from "./usePqKeyDiscovery";

const progressLabel = (progress: PqScanProgressState): string => {
  const name =
    progress.label ?? (progress.address ? truncateMiddle(progress.address, 13) : `Account ${progress.accountIndex}`);
  const address =
    progress.label && progress.address
      ? ` · ${truncateMiddle(progress.address, 13)}`
      : "";
  return `${name}${address} · key ${progress.keyIndex} of ${progress.keysPerAccount}`;
};

/** Percentage of the whole scan; the text keeps showing the current account. */
const progressWidth = (progress?: PqScanProgressState): number => {
  if (!progress) {
    return 0;
  }
  if (progress.overallKeys) {
    return Math.min(
      100,
      ((progress.overallKeyIndex ?? 0) / progress.overallKeys) * 100
    );
  }
  return (progress.keyIndex / progress.keysPerAccount) * 100;
};

/** Progress of a TZIP key scan: a bar plus monospaced counters. */
export const PqScanProgress = ({
  progress,
}: {
  progress?: PqScanProgressState;
}) => (
  <div data-testid="pq-scan-progress">
    <div
      className="
        relative overflow-hidden rounded-full bg-surface-raised block-1
        inline-full
      "
      data-testid="scan-progress-bar"
    >
      <div
        className="rounded-full bg-primary block-full"
        style={{
          width: `${progressWidth(progress)}%`,
        }}
      />
    </div>
    <p
      className="mbs-3 font-mono text-xs text-text-muted"
      data-testid="scan-progress-text"
    >
      {progress ? progressLabel(progress) : "Preparing…"}
    </p>
    <p className="m-0 font-mono text-xs text-text-subtle">
      {progress?.derived ?? 0} derived · {progress?.matched ?? 0} matched
    </p>
  </div>
);
