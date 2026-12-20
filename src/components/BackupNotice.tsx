import { Button } from "@amami/components";
import {
  settingsActions,
  shouldShowBackupNotice,
  useAppDispatch,
  useAppSelector,
} from "@amami/state";

import { DownloadIcon } from "../assets/icons";
import { useSaveBackup } from "../utils/useSaveBackup";

/**
 * Non-blocking reminder to download a local backup. It sits on the bottom-left
 * corner so it never covers the toasts (bottom-right) and can be dismissed
 * until the next secret is saved.
 */
export const BackupNotice = () => {
  const settings = useAppSelector(state => state.settings);
  const dispatch = useAppDispatch();
  const { onOpen, content } = useSaveBackup();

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
          <div className="
            flex items-start gap-3 rounded-lg border border-gray-700
            bg-gray-900/95 px-4 py-3 shadow-lg backdrop-blur-xs
          ">
            <DownloadIcon
              className="mbs-0.5 shrink-0 text-green-light block-4 inline-4"
              stroke="currentColor"
            />
            <div className="flex-1 min-inline-0">
              <p className="m-0 text-sm font-semibold text-gray-100">
                Back up your wallet
              </p>
              <p className="mbs-1 text-xs text-gray-400">
                Save a local backup so your keys never depend on Amami.
              </p>
              <div className="mbs-3 flex items-center gap-2">
                <Button onClick={onOpen} size="xs" type="button">
                  Download backup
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
