import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ChevronRightIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M6.75 4.5L11.25 9L6.75 13.5" />
  </IconBase>
);
