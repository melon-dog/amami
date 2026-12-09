import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ExclamationIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-orange)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.2"
    viewBox="0 0 12 12"
    {...props}
  >
    <circle cx="6" cy="6" r="5.1" />
    <path d="M6 3.5V6.4M6 8.35H6.01" />
  </IconBase>
);
