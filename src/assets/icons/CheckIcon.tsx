import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const CheckIcon = (props: IconProps) => (
  <IconBase
    stroke="white"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M3.75 9.25L7.25 12.75L14.25 5.25" />
  </IconBase>
);
