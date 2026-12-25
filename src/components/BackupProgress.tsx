import { CURRENT_KDF, kdfDisplayName } from "@amami/crypto";

/** Progress of the backup re-encryption shown before the file is downloaded. */
export const BackupProgress = ({
  done,
  total,
}: {
  done: number;
  total: number;
}) => {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <div
      className="flex flex-col gap-2 p-6 text-sm text-text-muted"
      data-testid="backup-progress"
    >
      <p className="m-0 text-text">
        Encrypting your backup with {kdfDisplayName(CURRENT_KDF)}…
      </p>
      <div
        aria-valuemax={total}
        aria-valuemin={0}
        aria-valuenow={done}
        className="
          relative overflow-hidden rounded-full bg-surface-raised block-1
          inline-full
        "
        data-testid="backup-progress-bar"
        role="progressbar"
      >
        <div
          className="rounded-full bg-primary block-full"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="m-0 text-xs">
        {total === 0 ? "Preparing…" : `${done} of ${total} secrets`}
      </p>
    </div>
  );
};
