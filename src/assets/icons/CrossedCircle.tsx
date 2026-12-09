import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const CrossedCircleIcon = (props: IconProps) => (
  <IconBase
    height="18px"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    width="18px"
    {...props}
  >
    <circle className="stroke-orange" cx="9" cy="9" r="6.75" />
    <path className="stroke-orange" d="M4.23 4.23L13.77 13.77" />
  </IconBase>
);
