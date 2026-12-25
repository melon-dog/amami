import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const FeedbackIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M12 3.5C16.6944 3.5 20.5 7.30558 20.5 12C20.5 16.6944 16.6944 20.5 12 20.5H3.5L4.85 16.45C3.99 15.18 3.5 13.65 3.5 12C3.5 7.30558 7.30558 3.5 12 3.5Z" />
    <path d="M8 10.25H16M8 14.25H12.5" />
  </IconBase>
);
