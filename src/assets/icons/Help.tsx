import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const HelpIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="3.25" />
    <path d="M5.99 5.99L9.7 9.7M14.3 14.3L18.01 18.01M18.01 5.99L14.3 9.7M9.7 14.3L5.99 18.01" />
  </IconBase>
);
