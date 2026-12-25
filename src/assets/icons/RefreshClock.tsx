import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const RefreshClockIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M2.75 9C2.75 12.4518 5.54822 15.25 9 15.25C12.4518 15.25 15.25 12.4518 15.25 9C15.25 5.54822 12.4518 2.75 9 2.75C6.98 2.75 5.18 3.71 4.05 5.2" />
    <path d="M4.05 2.75V5.2H6.5" />
    <path d="M9 5.75V9L11.25 10.75" />
  </IconBase>
);
