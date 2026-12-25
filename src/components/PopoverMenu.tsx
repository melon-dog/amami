import { Button, Popover, Separator, cn, useDisclosure } from "@amami/components";
import { type PropsWithChildren, type ReactElement, type ReactNode } from "react";

import { ThreeDotsIcon } from "../assets/icons";

export const MENU_ICON_CLASSES = "stroke-inherit block-4 inline-4";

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
      positioning={{ placement }}
    >
      <Popover.Trigger asChild>
        <Button
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label="More options"
          className="
            grid shrink-0 place-items-center rounded-md text-text-muted
            transition-colors block-8 inline-8
            hover:bg-surface-raised hover:text-text
            data-[open=true]:bg-surface-raised data-[open=true]:text-text
          "
          data-testid="popover-cta"
          data-open={open}
          unstyled
        >
          <ThreeDotsIcon className="block-5 inline-5" fill="currentColor" stroke="currentColor" />
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content role="menu">
          <Popover.Body
            className="min-inline-52"
            onClick={event => {
              if ((event.target as HTMLElement).closest("button")) {
                onClose();
              }
            }}
          >
            {children}
          </Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
};

type PopoverMenuItemProps = {
  className?: string;
  disabled?: boolean;
  icon?: ReactElement;
  label: ReactNode;
  onClick: () => void;
  separated?: boolean;
  testId?: string;
  title?: string;
  tone?: "default" | "danger";
};

export const PopoverMenuItem = ({
  className,
  disabled = false,
  icon,
  label,
  onClick,
  separated = false,
  testId,
  title,
  tone = "default",
}: PopoverMenuItemProps) => (
  <>
    {separated && <Separator className="mbs-1 mbe-1" />}
    <Button
      className={cn(
        `
          data-[tone=danger]:text-danger-light
          data-[tone=danger]:hover:bg-danger/10
          data-[tone=danger]:hover:text-danger-light
        `,
        className
      )}
      data-testid={testId}
      data-tone={tone}
      disabled={disabled}
      onClick={onClick}
      role="menuitem"
      title={title}
      variant="popover"
    >
      {icon}
      <span className="flex-1 truncate text-start">{label}</span>
    </Button>
  </>
);
