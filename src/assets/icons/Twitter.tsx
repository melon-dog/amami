import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const TwitterIcon = (props: IconProps) => (
  <IconBase
    data-testid="twitter-icon"
    fill="black"
    viewBox="0 0 20 18"
    {...props}
  >
    <path d="M0.38 0L7.81 9.93L0.33 18H2.02L8.56 10.93L13.84 18H19.57L11.72 7.51L18.68 0H17L10.97 6.51L6.1 0H0.38ZM2.85 1.24H5.48L17.09 16.76H14.46L2.85 1.24Z" />
  </IconBase>
);
