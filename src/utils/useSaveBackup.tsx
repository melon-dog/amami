import { useDownloadBackupFile } from "@amami/state";
import { Dialog, Portal, useDisclosure } from "@amami/components";

import { persistor } from "./persistor";
import { MasterPassword } from "../components/Onboarding/masterPassword/MasterPassword";

export const useSaveBackup = () => {
  const { open, onClose, onOpen } = useDisclosure();
  const downloadBackupFile = useDownloadBackupFile(() => persistor.flush());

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
              <MasterPassword
                onClose={onClose}
                onVerify={async () => {
                  await downloadBackupFile();
                  onClose();
                }}
              />
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    ),

    onOpen,
  };
};
