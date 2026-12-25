import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const WindowLinkIcon = (props: IconProps) => (
  <IconBase
    height="14px"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.25"
    viewBox="0 0 14 14"
    width="14px"
    {...props}
  >
    <path d="M6.5 2H3C2.0335 2 1.25 2.7835 1.25 3.75V11C1.25 11.9665 2.0335 12.75 3 12.75H10.25C11.2165 12.75 12 11.9665 12 11V7.5" />
    <path d="M9.25 1.25H12.75V4.75M12.5 1.5L6.75 7.25" />
  </IconBase>
);
