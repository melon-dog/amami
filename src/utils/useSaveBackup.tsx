import {
  type ReencryptProgress,
  useDownloadBackupFile,
} from "@amami/state";
import { CURRENT_KDF, kdfDisplayName } from "@amami/crypto";
import { Dialog, Portal, useDisclosure } from "@amami/components";

import { useState } from "react";

import { version as appVersion } from "../../package.json";

import { persistor } from "./persistor";
import { MasterPassword } from "../components/Onboarding/masterPassword/MasterPassword";

export const useSaveBackup = () => {
  const { open, onClose, onOpen } = useDisclosure();
  const downloadBackupFile = useDownloadBackupFile(appVersion, () => persistor.flush());
  const [progress, setProgress] = useState<ReencryptProgress>();

  const onVerify = async (password: string) => {
    setProgress({ done: 0, total: 0 });
    try {
      await downloadBackupFile(password, setProgress);
      onClose();
    } finally {
      setProgress(undefined);
    }
  };

  return {
    content: (
      <Dialog.Root
        closeOnInteractOutside={false}
        onOpenChange={e => {
          if (!e.open) {
            onClose();
          }
        }}
        open={open}
        placement="center"
      >
        <Portal>
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.CloseTrigger aria-label="Close" />
              </Dialog.Header>
              {progress ? (
                <div
                  className="flex flex-col gap-2 p-6 text-sm text-gray-400"
                  data-testid="backup-progress"
                >
                  <p className="m-0 text-gray-200">
                    Encrypting your backup with {kdfDisplayName(CURRENT_KDF)}…
                  </p>
                  <p className="m-0 text-xs">
                    {progress.total === 0
                      ? "Preparing…"
                      : `${progress.done} of ${progress.total} secrets`}
                  </p>
                </div>
              ) : (
                <MasterPassword onClose={onClose} onVerify={onVerify} />
              )}
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    ),

    onOpen,
  };
};
