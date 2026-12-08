import { useSpendableBalanceOfAllAccounts } from "@amami/state";
import { Separator, Skeleton } from "@amami/components";

import { type ReactElement, memo } from "react";

import { AppHeaderStrip } from "./AppHeaderStrip";
import { AppVersion } from "./AppVersion";
import { CollapseMenuButton, useCollapseMenu } from "./CollapseMenuButton";
import { MakiLogo } from "./MakiLogo";
import { NetworkSelector } from "./NetworkSelector";
import { TezRecapDisplay } from "./TezRecapDisplay";
import { UpdateAppButton } from "./UpdateAppButton";
import { useIsActiveNavItem } from "./useIsActiveNavItem";
import {
  AccountsIcon,
  AddressBookIcon,
  BatchIcon,
  CoinIcon,
  DiamondIcon,
  GearIcon,
  HelpIcon,
  RefreshClockIcon,
} from "../assets/icons";

type NavItem = {
  label: string;
  to: string;
  icon: ReactElement;
  className?: string;
};

const MAIN_NAV_ITEMS: NavItem[] = [
  { icon: <AccountsIcon />, label: "Accounts", to: "/home" },
  { icon: <DiamondIcon />, label: "NFTs", to: "/nfts" },
  {
    icon: <RefreshClockIcon className="block-6 inline-6" />,
    label: "Operations",
    to: "/operations",
  },
  { icon: <CoinIcon />, label: "Tokens", to: "/tokens" },
  { icon: <BatchIcon />, label: "Batch", to: "/batch" },
];

const SECONDARY_NAV_ITEMS: NavItem[] = [
  {
    className: "mbs-5.5",
    icon: <AddressBookIcon />,
    label: "Address Book",
    to: "/address-book",
  },
  { icon: <GearIcon />, label: "Settings", to: "/settings" },
  { icon: <HelpIcon />, label: "Help", to: "/help" },
];

export const SideNavbar = () => {
  const { isCollapsed, toggle } = useCollapseMenu();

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
            {MAIN_NAV_ITEMS.map(item => (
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
          {SECONDARY_NAV_ITEMS.map(item => (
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
    <a href={`#${to}`}>
      <div
        className={`
          mbe-2 flex cursor-pointer items-center justify-start rounded-sm p-2.5
          ${className ?? ""}
        `}
        style={{
          width: isCollapsed ? "44px" : "176px",
          background: isSelected ? "var(--color-gray-600)" : "transparent",
        }}
      >
        {icon}
        {!isCollapsed && <p className="ms-2.5 text-sm">{label}</p>}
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
