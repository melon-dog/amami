import { type ReactElement } from "react";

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

export type NavItem = {
  label: string;
  to: string;
  icon: ReactElement;
  className?: string;
  isHideable?: boolean;
};

export const MAIN_NAV_ITEMS: NavItem[] = [
  { icon: <AccountsIcon stroke="currentColor" />, label: "Accounts", to: "/home" },
  {
    icon: <DiamondIcon stroke="currentColor" />,
    isHideable: true,
    label: "NFTs",
    to: "/nfts",
  },
  {
    icon: <RefreshClockIcon className="block-6 inline-6" stroke="currentColor" />,
    isHideable: true,
    label: "Operations",
    to: "/operations",
  },
  {
    icon: <CoinIcon stroke="currentColor" />,
    isHideable: true,
    label: "Tokens",
    to: "/tokens",
  },
  { icon: <BatchIcon stroke="currentColor" />, isHideable: true, label: "Batch", to: "/batch" },
];

export const SECONDARY_NAV_ITEMS: NavItem[] = [
  {
    className: "mbs-5.5",
    icon: <AddressBookIcon stroke="currentColor" />,
    isHideable: true,
    label: "Address Book",
    to: "/address-book",
  },
  { icon: <GearIcon stroke="currentColor" />, label: "Settings", to: "/settings" },
  { icon: <HelpIcon stroke="currentColor" />, isHideable: true, label: "Help", to: "/help" },
];

export const ALL_NAV_ITEMS = [...MAIN_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

export const HIDEABLE_NAV_ITEMS = ALL_NAV_ITEMS.filter(item => item.isHideable);

export const getNavSection = (pathname: string) =>
  ALL_NAV_ITEMS.find(({ to }) => pathname === to || pathname.startsWith(`${to}/`))?.to;
