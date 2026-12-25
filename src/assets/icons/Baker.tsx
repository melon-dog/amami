import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const BakerIcon = (props: IconProps) => (
  <IconBase
    data-testid="baker-icon"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M3 10.5C3 7.5 5.4 5.5 9 5.5C12.6 5.5 15 7.5 15 10.5C15 12.2 14.1 13.5 12.8 14H5.2C3.9 13.5 3 12.2 3 10.5Z" />
    <path d="M5.6 7.4L7.2 10.3" />
    <path d="M8.6 6.2L10.2 9.4" />
    <path d="M11.6 7.1L13.1 9.9" />
  </IconBase>
);