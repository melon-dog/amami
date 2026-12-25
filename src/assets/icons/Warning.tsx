import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const WarningIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-warning)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 40 40"
    {...props}
  >
    <path d="M20 14.5V20.5M20 25.5H20.02" />
    <path d="M16.12 8.28L5.32 27.6C3.92 30.1 5.73 33.2 8.6 33.2H31.4C34.27 33.2 36.08 30.1 34.68 27.6L23.88 8.28C22.44 5.7 17.56 5.7 16.12 8.28Z" />
  </IconBase>
);
