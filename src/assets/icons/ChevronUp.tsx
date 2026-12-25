import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ChevronUpIcon = (props: IconProps) => (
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
    <path d="M4.5 11.25L9 6.75L13.5 11.25" />
  </IconBase>
);
