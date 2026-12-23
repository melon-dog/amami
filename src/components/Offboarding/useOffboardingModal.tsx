import { Dialog, Portal, useDisclosure } from "@amami/components";

import { OffboardingForm } from "./OffboardingForm";

export const useOffboardingModal = () => {
  const { open, onOpen, onClose } = useDisclosure();

  return {
    modalElement: (
      <Dialog.Root
        onOpenChange={e => {
          if (!e.open) {
            onClose();
          }
        }}
        open={open}
        placement="center"
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content className="bg-gray-900">
              <OffboardingForm onClose={onClose} />
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    ),

    onOpen,
  };
};
