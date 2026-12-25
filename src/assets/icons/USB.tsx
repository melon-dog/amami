import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const USBIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M20.5 11L18.45 7C17.92 5.98 16.87 5.25 15.72 5.25H8.28C7.13 5.25 6.08 5.98 5.55 7L3.5 11" />
    <path d="M3.5 11H20.5V15.5C20.5 17.43 18.93 19 17 19H7C5.07 19 3.5 17.43 3.5 15.5V11Z" />
    <path d="M14.75 15H17.25" />
  </IconBase>
);
