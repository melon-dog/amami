import { Menu, Separator, cn, useDisclosure } from "@amami/components";
import { type PropsWithChildren, type ReactElement, type ReactNode } from "react";

import { ThreeDotsIcon } from "../assets/icons";

export const MENU_ICON_CLASSES = "stroke-inherit block-4 inline-4";

type PopoverMenuProps = PropsWithChildren<{
  placement?: "bottom-start" | "bottom-end";
}>;

export const PopoverMenu = ({ children, placement = "bottom-start" }: PopoverMenuProps) => {
  const { onOpen, onClose, open } = useDisclosure();

  return (
    <Menu.Root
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
      <Menu.Trigger asChild>
        <button
          aria-label="More options"
          className="
            grid shrink-0 place-items-center rounded-md text-text-muted
            transition-colors block-8 inline-8
            hover:bg-surface-raised hover:text-text
            data-[open=true]:bg-surface-raised data-[open=true]:text-text
          "
          data-testid="popover-cta"
          data-open={open}
          type="button"
        >
          <ThreeDotsIcon className="block-5 inline-5" fill="currentColor" stroke="currentColor" />
        </button>
      </Menu.Trigger>
      <Menu.Positioner>
        <Menu.Content className="min-inline-52">{children}</Menu.Content>
      </Menu.Positioner>
    </Menu.Root>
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
    <Menu.Item
      className={cn(
        `
          justify-start stroke-text-subtle min-block-8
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
      title={title}
    >
      {icon}
      <span className="flex-1 truncate text-start">{label}</span>
    </Menu.Item>
  </>
);
