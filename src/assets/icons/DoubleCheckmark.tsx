import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const DoubleCheckmarkIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M2.5 12.5L6.75 16.75L15.5 7.25" />
    <path d="M9.75 13.25L13 16.75L21.5 7.25" />
  </IconBase>
);
