import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const CoinIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <ellipse cx="12" cy="10.375" rx="7.5" ry="4.25" />
    <path d="M4.5 10.375v3.25a7.5 4.25 0 0 0 15 0v-3.25" />
    <ellipse cx="12" cy="10.375" rx="3.5" ry="2" />
  </IconBase>
);
