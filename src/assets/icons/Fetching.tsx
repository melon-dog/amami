import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const FetchingIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-muted)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M15.15 9.75C15.22 9.5 15.25 9.25 15.25 9C15.25 5.54822 12.4518 2.75 9 2.75C6.98 2.75 5.18 3.71 4.05 5.2" />
    <path d="M4.05 2.75V5.2H6.5" />
    <path d="M2.85 8.25C2.78 8.5 2.75 8.75 2.75 9C2.75 12.4518 5.54822 15.25 9 15.25C11.02 15.25 12.82 14.29 13.95 12.8" />
    <path d="M13.95 15.25V12.8H11.5" />
  </IconBase>
);
