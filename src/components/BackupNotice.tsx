import { Button } from "@amami/components";
import {
  settingsActions,
  shouldShowBackupNotice,
  useAppDispatch,
  useAppSelector,
} from "@amami/state";

import { WarningIcon } from "../assets/icons";
import { useSaveBackup } from "../utils/useSaveBackup";

/**
 * Non-blocking alert to download a local backup. It sits on the bottom-left
 * corner of the content area so it never covers the toasts (bottom-right) and
 * can be dismissed until the next secret is saved.
 */
export const BackupNotice = () => {
  const settings = useAppSelector(state => state.settings);
  const dispatch = useAppDispatch();
  const { onOpen, content } = useSaveBackup();
  const hasBackup = settings.lastBackupAt !== undefined;

  return (
    <>
      {shouldShowBackupNotice(settings) && (
        <div
          className="
            absolute inset-s-6 inset-be-4 z-40
            inline-[min(24rem,calc(100vw-2rem))]
          "
          data-testid="backup-notice"
        >
          <div
            className="
              flex items-start gap-3 rounded-lg border border-danger/50
              bg-surface/95 px-4 py-3 shadow-lg backdrop-blur-xs
            "
            role="alert"
          >
            <WarningIcon className="mbs-0.5 shrink-0 block-4 inline-4" />
            <div className="flex-1 min-inline-0">
              <p className="m-0 text-sm font-semibold text-danger-light">
                {hasBackup ? "Your backup is out of date" : "No backup yet"}
              </p>
              <p className="mbs-1 text-xs text-text-muted">
                {hasBackup
                  ? "You saved new secrets after your last backup. Download a new backup to include them."
                  : "Your seed phrases and secret keys exist only on this device. Download a backup or write them down to keep a copy outside it."}
              </p>
              <p className="mbs-1 text-xs text-text-subtle">
                The rescue key is not a backup: it cannot recover a lost key, only the
                account's funds if the network deprecates an insecure signature scheme.
              </p>
              <div className="mbs-3 flex items-center gap-2">
                <Button onClick={onOpen} size="xs" type="button">
                  Back up now
                </Button>
                <Button
                  data-testid="backup-notice-dismiss"
                  onClick={() =>
                    dispatch(
                      settingsActions.dismissBackupNotice(Date.now())
                    )
                  }
                  size="xs"
                  type="button"
                  variant="ghost"
                >
                  Dismiss
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      {content}
    </>
  );
};
