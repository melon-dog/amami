import { Button, Popover, useDisclosure } from "@amami/components";
import { type PropsWithChildren } from "react";

import { ThreeDotsIcon } from "../assets/icons";

type PopoverMenuProps = PropsWithChildren<{
  placement?: "bottom-start" | "bottom-end";
}>;

export const PopoverMenu = ({ children, placement = "bottom-start" }: PopoverMenuProps) => {
  const { onOpen, onClose, open } = useDisclosure();
  return (
    <Popover.Root
      onOpenChange={e => {
        if (e.open) {
          onOpen();
        } else {
          onClose();
        }
      }}
      open={open}
      positioning={{
        placement,
      }}
    >
      <Popover.Trigger asChild>
        <Button
          className="rounded-full border-0 p-0 block-6 min-inline-6"
          data-testid="popover-cta"
          style={{ background: open ? "var(--color-green)" : "var(--color-gray-500)" }}
          unstyled
        >
          <div className="flex items-center justify-center">
            <ThreeDotsIcon />
          </div>
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content className="bg-gray-700 inline-25">
          <Popover.Body className="rounded-lg">{children}</Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
};
