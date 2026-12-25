import { cn } from "@amami/components";
import { type ReactElement, memo } from "react";

import { useIsActiveNavItem } from "./useIsActiveNavItem";

const SELECTED_MENU_ITEM_CLASSES = `
  rounded-e-md bg-surface-raised text-text font-medium
`;

const UNSELECTED_MENU_ITEM_CLASSES = `
  rounded-md bg-transparent text-text-muted
  hover:bg-surface-raised hover:text-text
`;

const MENU_ITEM_CLASSES = `
  relative mbe-0.5 flex items-center justify-start px-3 py-2 select-none
  motion-safe:transition-colors motion-safe:duration-150
  focus:outline-none
`;

const MENU_ITEM_CONTENT_CLASSES = "flex items-center";

export const SidebarMenuItem = memo(function SidebarMenuItem({
  icon,
  label,
  to,
  className,
}: {
  label: string;
  icon: ReactElement;
  to: string;
  className?: string;
}) {
  const isSelected = useIsActiveNavItem(to);

  return (
    <a aria-current={isSelected ? "page" : undefined} href={`#${to}`}>
      <div
        className={cn(
          MENU_ITEM_CLASSES,
          isSelected ? SELECTED_MENU_ITEM_CLASSES : UNSELECTED_MENU_ITEM_CLASSES,
          className
        )}
      >
        {isSelected && (
          <span
            aria-hidden="true"
            className="
              absolute inset-s-0 inset-bs-0 bg-primary block-full inline-0.5
            "
          />
        )}
        <span className={MENU_ITEM_CONTENT_CLASSES}>
          {icon}
          <p className="ms-2.5 text-sm">{label}</p>
        </span>
      </div>
    </a>
  );
});
