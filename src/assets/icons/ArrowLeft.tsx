import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ArrowLeftIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M11.25 4.25L6.5 9L11.25 13.75" />
  </IconBase>
);
