import { useDownloadBackupFile } from "@amami/state";
import { Dialog, Portal, useDisclosure } from "@amami/components";

import { MasterPassword } from "../components/Onboarding/masterPassword/MasterPassword";

export const useSaveBackup = () => {
  const { open, onClose, onOpen } = useDisclosure();
  const downloadBackupFile = useDownloadBackupFile();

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
                onVerify={() => {
                  downloadBackupFile();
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
