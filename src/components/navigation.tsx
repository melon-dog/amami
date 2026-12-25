import { type ReactElement } from "react";

import {
  AccountsIcon,
  AddressBookIcon,
  BakerIcon,
  BatchIcon,
  CoinIcon,
  DiamondIcon,
  GearIcon,
  HelpIcon,
  RefreshClockIcon,
} from "../assets/icons";

export const NAV_PATHS = {
  home: "/home",
  nfts: "/nfts",
  operations: "/operations",
  rewards: "/rewards",
  tokens: "/tokens",
  batch: "/batch",
  addressBook: "/address-book",
  settings: "/settings",
  help: "/help",
} as const;

export type NavItem = {
  label: string;
  to: string;
  icon: ReactElement;
  className?: string;
  isHideable?: boolean;
};

const NAV_ICON_CLASSES = "block-5 inline-5";

export const MAIN_NAV_ITEMS: NavItem[] = [
  {
    icon: <AccountsIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    label: "Accounts",
    to: NAV_PATHS.home,
  },
  {
    icon: <DiamondIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "NFTs",
    to: NAV_PATHS.nfts,
  },
  {
    icon: <RefreshClockIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Operations",
    to: NAV_PATHS.operations,
  },
  {
    icon: <BakerIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Rewards",
    to: NAV_PATHS.rewards,
  },
  {
    icon: <CoinIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Tokens",
    to: NAV_PATHS.tokens,
  },
  {
    icon: <BatchIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Batch",
    to: NAV_PATHS.batch,
  },
];

export const SECONDARY_NAV_ITEMS: NavItem[] = [
  {
    className: "mbs-5.5",
    icon: <AddressBookIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Address Book",
    to: NAV_PATHS.addressBook,
  },
  {
    icon: <GearIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    label: "Settings",
    to: NAV_PATHS.settings,
  },
  {
    icon: <HelpIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Help",
    to: NAV_PATHS.help,
  },
];

export const ALL_NAV_ITEMS = [...MAIN_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

export const HIDEABLE_NAV_ITEMS = ALL_NAV_ITEMS.filter(item => item.isHideable);

const findNavItem = (pathname: string) =>
  ALL_NAV_ITEMS.find(({ to }) => pathname === to || pathname.startsWith(`${to}/`));

export const getNavSection = (pathname: string) => findNavItem(pathname)?.to;

export const getNavItemLabel = (pathname: string) =>
  findNavItem(pathname)?.label ?? MAIN_NAV_ITEMS[0].label;
