import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const CheckmarkIcon = (props: IconProps) => (
  <IconBase viewBox="0 0 18 18" width="18px" height="18px" {...props}>
    <path
      className="stroke-green"

      d="M6 9.25L7.84615 11.25L12 6.75M15.75 9C15.75 12.7279 12.7279 15.75 9 15.75C5.27208 15.75 2.25 12.7279 2.25 9C2.25 5.27208 5.27208 2.25 9 2.25C12.7279 2.25 15.75 5.27208 15.75 9Z"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
