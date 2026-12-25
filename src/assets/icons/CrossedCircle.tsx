import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const CrossedCircleIcon = (props: IconProps) => (
  <IconBase
    defaultSize="md"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    {...props}
  >
    <circle className="stroke-danger" cx="9" cy="9" r="6.75" />
    <path className="stroke-danger" d="M4.23 4.23L13.77 13.77" />
  </IconBase>
);
