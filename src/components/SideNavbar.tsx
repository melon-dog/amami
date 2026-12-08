import { useHiddenSections, useSpendableBalanceOfAllAccounts } from "@amami/state";
import { Separator, Skeleton, cn } from "@amami/components";

import { type ReactElement, memo } from "react";

import { AppHeaderStrip } from "./AppHeaderStrip";
import { AppVersion } from "./AppVersion";
import { MakiLogo } from "./MakiLogo";
import { MAIN_NAV_ITEMS, SECONDARY_NAV_ITEMS } from "./navigation";
import { NetworkSelector } from "./NetworkSelector";
import { TezRecapDisplay } from "./TezRecapDisplay";
import { UpdateAppButton } from "./UpdateAppButton";
import { useIsActiveNavItem } from "./useIsActiveNavItem";

export const SideNavbar = () => {
  const hiddenSections = useHiddenSections();
  const isVisible = (to: string) => !hiddenSections.includes(to);

  return (
    <div
      className="flex flex-col bg-gray-900"
      data-testid="side-navbar"
      style={{ padding: "0 30px 30px", width: "236px" }}
    >
      <AppHeaderStrip topOffset={42}>
        <div className="flex items-center justify-between block-9.5">
          <MakiLogo className="rounded-lg bg-white block-9.5 inline-9.5" />
          <NetworkSelector />
        </div>
      </AppHeaderStrip>
      <div className="flex flex-1 flex-col justify-between">
        <div className="block-full">
          <UpdateAppButton />
          <TotalBalance />
          <div>
            {MAIN_NAV_ITEMS.filter(item => isVisible(item.to)).map(item => (
              <MenuItem
                className={item.className}
                icon={item.icon}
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
              key={item.to}
              label={item.label}
              to={item.to}
            />
          ))}
          <AppVersion className="mbs-6 text-start text-sm text-gray-450" />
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
  className,
}: {
  label: string;
  icon: ReactElement;
  to: string;
  className?: string;
}) {
  const isSelected = useIsActiveNavItem(to);

  return (
    <a aria-current={isSelected ? "page" : undefined} className="group" href={`#${to}`}>
      <div
        className={cn(
          MENU_ITEM_CLASSES,
          isSelected ? SELECTED_MENU_ITEM_CLASSES : UNSELECTED_MENU_ITEM_CLASSES,
          className
        )}
        style={{ width: "176px" }}
      >
        <span className={MENU_ITEM_CONTENT_CLASSES}>
          {icon}
          <p className="ms-2.5 text-sm">{label}</p>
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
