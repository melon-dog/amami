import { useAsyncActionHandler } from "@amami/state";
import { Button, Dialog, useDynamicModalContext } from "@amami/components";

import { WarningIcon } from "../assets/icons";

export const ConfirmationModal = ({
  title,
  description,
  buttonLabel,
  onSubmit,
}: {
  title: string;
  buttonLabel: string;
  description?: string;
  onSubmit: () => unknown;
}) => {
  const { onClose } = useDynamicModalContext();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const onClick = () => {
    void handleAsyncAction(async () => {
      await onSubmit();
      onClose();
    });
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header className="mbe-2.5 text-center">
          <div>
            <WarningIcon className="mbe-4 block-10 inline-10" />
          </div>
          <h2 className="font-semibold">{title}</h2>
          <Dialog.CloseTrigger aria-label="Close" />
        </Dialog.Header>
        {description && (
          <Dialog.Body>
            <p className="text-center text-gray-400" data-testid="description">
              {description}
            </p>
          </Dialog.Body>
        )}
        <Dialog.Footer>
          <Button
            className="inline-full"
            disabled={isLoading}
            loading={isLoading}
            onClick={onClick}
            size="lg"
            variant="warning"
          >
            {buttonLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
