import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const CheckmarkIcon = (props: IconProps) => (
  <IconBase
    height="18px"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    width="18px"
    {...props}
  >
    <circle className="stroke-success" cx="9" cy="9" r="6.75" />
    <path className="stroke-success" d="M6.1 9.15L8.05 11.1L12.1 6.85" />
  </IconBase>
);
