import { truncateMiddle } from "@amami/tezos";

import { type SeedKeyRecoveryProgress } from "./useSeedKeyRecovery";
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

const ProgressTrack = ({
  percent,
  testId,
}: {
  percent: number;
  testId: string;
}) => (
  <div
    className="
      relative overflow-hidden rounded-full bg-surface-raised block-1
      inline-full
    "
    data-testid={testId}
  >
    <div
      className="rounded-full bg-primary block-full"
      style={{
        width: `${percent}%`,
      }}
    />
  </div>
);

/** Progress of a TZIP key scan: a bar plus monospaced counters. */
export const PqScanProgress = ({
  progress,
}: {
  progress?: PqScanProgressState;
}) => (
  <div data-testid="pq-scan-progress">
    <ProgressTrack percent={progressWidth(progress)} testId="scan-progress-bar" />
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

/** Progress of the key encryption phase after a seed scan. */
export const RecoveryProgress = ({
  progress,
}: {
  progress: SeedKeyRecoveryProgress;
}) => {
  const percent =
    progress.total > 0
      ? Math.min(100, (progress.done / progress.total) * 100)
      : 0;
  return (
    <div data-testid="pq-recovery-progress">
      <ProgressTrack percent={percent} testId="recovery-progress-bar" />
      <p
        className="mbs-3 font-mono text-xs text-text-muted"
        data-testid="recovery-progress-text"
      >
        Encrypting recovered keys · {progress.done} of {progress.total}
      </p>
    </div>
  );
};
