import { IconButton } from "@amami/components";

import { ArrowLeftIcon } from "../assets/icons";

export const ModalBackButton = ({ onClick }: { onClick: () => void }) => (
  <IconButton
    aria-label="Back"
    className="absolute inset-s-2.5 inset-bs-2.5 text-gray-400"
    data-testid="back-button"
    onClick={onClick}
    size="sm"
    variant="ghost"
  >
    <ArrowLeftIcon className="block-5 inline-6" />
  </IconButton>
);
