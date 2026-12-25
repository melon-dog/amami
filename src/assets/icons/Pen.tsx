import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const PenIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.35"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M3 15L3.45 12.15L12.35 3.25C12.9 2.7 13.8 2.7 14.35 3.25L14.75 3.65C15.3 4.2 15.3 5.1 14.75 5.65L5.85 14.55L3 15Z" />
    <path d="M11.15 4.45L13.55 6.85" />
  </IconBase>
);
