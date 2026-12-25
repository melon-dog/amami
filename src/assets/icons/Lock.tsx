import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const LockIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <rect height="11" rx="3" width="15" x="4.5" y="10" />
    <path d="M7.5 10V7.5C7.5 5.01472 9.51472 3 12 3C14.4853 3 16.5 5.01472 16.5 7.5V10" />
    <path d="M12 14.25V16.75" />
  </IconBase>
);
