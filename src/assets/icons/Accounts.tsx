import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const AccountsIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <rect height="7" rx="2" width="7" x="3.5" y="3.5" />
    <rect height="7" rx="2" width="7" x="13.5" y="3.5" />
    <rect height="7" rx="2" width="7" x="3.5" y="13.5" />
    <rect height="7" rx="2" width="7" x="13.5" y="13.5" />
  </IconBase>
);
