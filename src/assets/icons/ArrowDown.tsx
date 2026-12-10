import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ArrowDownIcon = (props: IconProps) => (
  <IconBase
    data-testid="arrow-down-icon"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M9 3.75v10.5m0 0 4.5-4.5M9 14.25l-4.5-4.5" />
  </IconBase>
);
