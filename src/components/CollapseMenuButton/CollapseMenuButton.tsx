import { type ComponentProps } from "react";

import { BurgerMenuIcon } from "../../assets/icons";

/**
 * Component used to toggle the side menu
 * should be used in conjunction with useCollapseMenu hook
 *
 * @param toggle - function to toggle the side menu (get it from the useCollapseMenu)
 */
export const CollapseMenuButton = ({
  toggle,
  className,
  ...props
}: ComponentProps<"div"> & { toggle: () => void }) => (
  <div
    data-testid="collapse-menu-button"
    onClick={toggle}
    {...props}
    className={`
      -me-3.5 flex cursor-pointer items-center justify-center rounded-sm
      block-11 inline-11
      hover:bg-gray-800
      ${className ?? ""}
    `}
  >
    <BurgerMenuIcon />
  </div>
);
