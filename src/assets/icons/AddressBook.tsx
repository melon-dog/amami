import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const AddressBookIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <rect height="18" rx="2.5" width="14.5" x="4" y="3" />
    <path d="M18.5 6.5H20.5M18.5 12H20.5M18.5 17.5H20.5" />
    <circle cx="11.25" cy="9.5" r="2.1" />
    <path d="M7.75 16.25C8.3 14.65 9.65 13.6 11.25 13.6C12.85 13.6 14.2 14.65 14.75 16.25" />
  </IconBase>
);
