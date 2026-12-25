import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const NoticeIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11.25V16M12 8.25H12.01" />
  </IconBase>
);
