import {
  type ReencryptProgress,
  useDownloadBackupFile,
} from "@amami/state";
import { Dialog, Portal, useDisclosure } from "@amami/components";

import { useState } from "react";

import { version as appVersion } from "../../package.json";

import { persistor } from "./persistor";
import { BackupProgress } from "../components/BackupProgress";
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
                <BackupProgress done={progress.done} total={progress.total} />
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
