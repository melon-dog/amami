import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const SlidersIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <circle cx="9.5" cy="6" r="2.25" />
    <path d="M3.5 6H7.25M11.75 6H20.5" />
    <circle cx="15.5" cy="12" r="2.25" />
    <path d="M3.5 12H13.25M17.75 12H20.5" />
    <circle cx="8" cy="18" r="2.25" />
    <path d="M3.5 18H5.75M10.25 18H20.5" />
  </IconBase>
);
