import { type PqScanProgress as PqScanProgressState } from "./usePqKeyDiscovery";

/** Progress of a TZIP key scan: a bar plus monospaced counters. */
export const PqScanProgress = ({
  progress,
}: {
  progress?: PqScanProgressState;
}) => (
  <div data-testid="pq-scan-progress">
    <div
      className="
        relative overflow-hidden rounded-full bg-gray-800 block-1 inline-full
      "
      data-testid="scan-progress-bar"
    >
      <div
        className="rounded-full bg-green transition-[width] block-full"
        style={{
          width: `${progress ? (progress.keyIndex / progress.keysPerAccount) * 100 : 0}%`,
        }}
      />
    </div>
    <p
      className="mbs-3 font-mono text-xs text-gray-400"
      data-testid="scan-progress-text"
    >
      {progress
        ? `Account ${progress.accountIndex} · ${progress.keyIndex} of ${progress.keysPerAccount}`
        : "Preparing…"}
    </p>
    <p className="m-0 font-mono text-xs text-gray-450">
      {progress?.derived ?? 0} derived · {progress?.matched ?? 0} matched
    </p>
  </div>
);
