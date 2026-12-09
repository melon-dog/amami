import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ThreeDotsIcon = (props: IconProps) => (
  <IconBase
    fill="var(--color-gray-300)"
    stroke="var(--color-gray-300)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 18 18"
    {...props}
  >
    <circle cx="4.5" cy="9" r="0.85" />
    <circle cx="9" cy="9" r="0.85" />
    <circle cx="13.5" cy="9" r="0.85" />
  </IconBase>
);
