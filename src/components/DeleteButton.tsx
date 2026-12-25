import { IconButton, type IconButtonProps, cn } from "@amami/components";

import { TrashIcon } from "../assets/icons";

type Props = Omit<IconButtonProps, "aria-label" | "children"> & { "aria-label"?: string };

/**
 * Quiet destructive icon action: a square rounded ghost button, shared by the
 * views that remove items so the trash never gets a filled background.
 */
export const DeleteButton = ({ className, ...props }: Props) => (
  <IconButton
    aria-label="Delete"
    className={cn(`
      text-text-muted
      hover:text-danger
    `, className)}
    variant="ghost"
    {...props}
  >
    <TrashIcon className="stroke-current block-3.5 inline-3.5" />
  </IconButton>
);
