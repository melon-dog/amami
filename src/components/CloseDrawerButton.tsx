import { IconButton } from "@amami/components";

import { XMarkIcon } from "../assets/icons";

export const CloseDrawerButton = ({
  ariaLabel = "Close drawer",
  onClose,
}: {
  ariaLabel?: string;
  onClose: () => void;
}) => (
  <IconButton
    aria-label={ariaLabel}
    className="
      rounded-md bg-transparent p-0 text-text-muted block-8 inline-8
      hover:bg-surface-raised/70 hover:text-text
    "
    data-testid="close-drawer-button"
    onClick={onClose}
    variant="unstyled"
  >
    <XMarkIcon className="block-6 inline-6" stroke="currentColor" />
  </IconButton>
);
