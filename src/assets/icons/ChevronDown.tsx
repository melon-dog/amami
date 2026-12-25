import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ChevronDownIcon = (props: IconProps) => (
  <IconBase
    height="18px"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 18 18"
    width="18px"
    {...props}
  >
    <path d="M4.5 6.75L9 11.25L13.5 6.75" />
  </IconBase>
);
