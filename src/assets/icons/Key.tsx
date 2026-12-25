import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const KeyIcon = (props: IconProps) => (
  <IconBase
    data-testid="key-icon"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    {...props}
  >
    <circle cx="11.65" cy="5.6" r="3.35" />
    <path d="M9.28 7.97L2.75 14.5L4.5 16.25M5.25 12L7 13.75" />
  </IconBase>
);
