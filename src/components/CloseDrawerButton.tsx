import { Button } from "@amami/components";

import { ExitArrowIcon } from "../assets/icons";

export const CloseDrawerButton = ({
  ariaLabel = "Close drawer",
  onClose,
}: {
  ariaLabel?: string;
  onClose: () => void;
}) => (
  <Button
    aria-label={ariaLabel}
    className="p-0! min-inline-6"
    data-testid="close-drawer-button"
    onClick={onClose}
    variant="CTAWithIcon"
  >
    <ExitArrowIcon stroke="currentcolor" />
  </Button>
);
