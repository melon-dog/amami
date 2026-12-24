import { Button, Dialog } from "@amami/components";

import { WarningIcon } from "../../../assets/icons";
import { useHistoryBackDismiss } from "../../../hooks/useHistoryBackDismiss";
import { ModalContentWrapper } from "../ModalContentWrapper";

export const RestoreBackupConfirm = ({
  isLoading,
  onCancel,
  onConfirm,
}: {
  isLoading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  useHistoryBackDismiss(() => {
    if (!isLoading) {
      onCancel();
    }
  });

  return (
    <ModalContentWrapper
      icon={<WarningIcon />}
      subtitle="The wallet currently in Amami will be replaced by the backup."
      title="Replace current wallet?"
    >
      <Dialog.Body>
        <div className="flex flex-col gap-4 inline-full">
          <p className="text-center text-sm/4.5 text-text-muted">
            This cannot be undone. Make sure you have a backup of the current wallet.
          </p>
          <Button
            className="inline-full"
            disabled={isLoading}
            loading={isLoading}
            onClick={onConfirm}
            size="lg"
          >
            Replace wallet
          </Button>
          <Button
            className="inline-full"
            disabled={isLoading}
            onClick={onCancel}
            size="lg"
            variant="tertiary"
          >
            Cancel
          </Button>
        </div>
      </Dialog.Body>
    </ModalContentWrapper>
  );
};
