import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const OutlineExclamationCircleIcon = (props: IconProps) => (
  <IconBase
    height="16px"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.3"
    viewBox="0 0 16 16"
    width="16px"
    {...props}
  >
    <circle cx="8" cy="8" r="6.5" />
    <path d="M8 4.75V8.5M8 11H8.01" />
  </IconBase>
);
