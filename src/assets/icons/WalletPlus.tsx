import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const WalletPlusIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M18 8V6.25C18 5.01 16.99 4 15.75 4H5.75C4.23 4 3 5.23 3 6.75V17.25C3 18.77 4.23 20 5.75 20H18.25C19.77 20 21 18.77 21 17.25V10.75C21 9.23 19.77 8 18.25 8H3" />
    <path d="M21 12H18.75C17.65 12 16.75 12.9 16.75 14C16.75 15.1 17.65 16 18.75 16H21" />
    <path d="M10 11.75V16.25M7.75 14H12.25" />
  </IconBase>
);
