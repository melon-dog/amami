import { useHiddenSections, useSpendableBalanceOfAllAccounts } from "@amami/state";
import { Separator, Skeleton } from "@amami/components";

import { type ReactElement, memo } from "react";

import { AppHeaderStrip } from "./AppHeaderStrip";
import { AppVersion } from "./AppVersion";
import { CollapseMenuButton, useCollapseMenu } from "./CollapseMenuButton";
import { MakiLogo } from "./MakiLogo";
import { MAIN_NAV_ITEMS, SECONDARY_NAV_ITEMS } from "./navigation";
import { NetworkSelector } from "./NetworkSelector";
import { TezRecapDisplay } from "./TezRecapDisplay";
import { UpdateAppButton } from "./UpdateAppButton";
import { useIsActiveNavItem } from "./useIsActiveNavItem";

export const SideNavbar = () => {
  const { isCollapsed, toggle } = useCollapseMenu();
  const hiddenSections = useHiddenSections();
  const isVisible = (to: string) => !hiddenSections.includes(to);

  const collapseMenuButton = (
    <CollapseMenuButton
      style={{ marginTop: isCollapsed ? 0 : "2px", marginRight: isCollapsed ? 0 : "-14px" }}
      toggle={toggle}
    />
  );

  return (
    <div
      className="flex flex-col bg-gray-900"
      data-testid={`side-navbar${isCollapsed ? "-collapsed" : ""}`}
      style={{
        alignItems: isCollapsed ? "center" : "normal",
        width: isCollapsed ? "80px" : "236px",
        padding: isCollapsed ? "0 20px 20px" : "0 30px 30px",
      }}
    >
      <AppHeaderStrip topOffset={42}>
        <div className="flex items-center justify-between block-9.5">
          {isCollapsed ? (
            collapseMenuButton
          ) : (
            <>
              <MakiLogo className="rounded-lg bg-white block-9.5 inline-9.5" />
              <div className="flex items-center">
                <NetworkSelector />
                {collapseMenuButton}
              </div>
            </>
          )}
        </div>
      </AppHeaderStrip>
      <div className="flex flex-1 flex-col justify-between">
        <div
          className="block-full"
          style={{
            alignItems: isCollapsed ? "center" : "normal",
            justifyContent: isCollapsed ? "space-around" : "normal",
            display: isCollapsed ? "flex" : "block",
          }}
        >
          {!isCollapsed && (
            <>
              <UpdateAppButton />
              <TotalBalance />
            </>
          )}
          <div>
            {MAIN_NAV_ITEMS.filter(item => isVisible(item.to)).map(item => (
              <MenuItem
                className={item.className}
                icon={item.icon}
                isCollapsed={isCollapsed}
                key={item.to}
                label={item.label}
                to={item.to}
              />
            ))}
          </div>
        </div>
        <div>
          <Separator />
          {SECONDARY_NAV_ITEMS.filter(item => isVisible(item.to)).map(item => (
            <MenuItem
              className={item.className}
              icon={item.icon}
              isCollapsed={isCollapsed}
              key={item.to}
              label={item.label}
              to={item.to}
            />
          ))}
          <AppVersion
            className={`
              mbs-6 text-sm text-gray-450
              ${isCollapsed ? "text-center" : `text-start`}
            `}
            isCollapsed={isCollapsed}
          />
        </div>
      </div>
    </div>
  );
};

const SELECTED_MENU_ITEM_CLASSES = `
  bg-gray-600
  hover:bg-gray-500
`;

const UNSELECTED_MENU_ITEM_CLASSES = `
  bg-transparent
  hover:bg-gray-800
`;

const MENU_ITEM_CLASSES = `
  mbe-2 flex cursor-pointer items-center justify-start rounded-sm p-2.5
  motion-safe:transition-colors motion-safe:duration-150
`;

const MENU_ITEM_CONTENT_CLASSES = `
  flex items-center
  motion-safe:transition-transform motion-safe:duration-150
  motion-safe:group-hover:translate-x-1
`;

const MenuItem = memo(function MenuItem({
  icon,
  label,
  to,
  isCollapsed,
  className,
}: {
  label: string;
  icon: ReactElement;
  to: string;
  isCollapsed: boolean;
  className?: string;
}) {
  const isSelected = useIsActiveNavItem(to);

  return (
    <a className="group" href={`#${to}`}>
      <div
        className={`
          ${MENU_ITEM_CLASSES}
          ${isSelected ? SELECTED_MENU_ITEM_CLASSES : UNSELECTED_MENU_ITEM_CLASSES}
          ${className ?? ""}
        `}
        style={{ width: isCollapsed ? "44px" : "176px" }}
      >
        <span className={MENU_ITEM_CONTENT_CLASSES}>
          {icon}
          {!isCollapsed && <p className="ms-2.5 text-sm">{label}</p>}
        </span>
      </div>
    </a>
  );
});

const TotalBalance = () => {
  const balance = useSpendableBalanceOfAllAccounts();

  return (
    <div className="mbs-6 mbe-9.25" data-testid="total-balance">
      <p className="mbe-1 text-sm">Balance</p>
      <div className="min-block-12.5">
        {balance ? (
          <TezRecapDisplay balance={balance.mutez} dollarBalance={balance.usd} />
        ) : (
          <div
            aria-label="Loading total balance"
            data-testid="total-balance-skeleton"
            role="status"
          >
            <div className="flex items-center block-6">
              <Skeleton className="rounded-sm block-4 inline-24" />
            </div>
            <div className="mbs-1.5 flex items-center block-5">
              <Skeleton className="rounded-sm block-3 inline-16" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
