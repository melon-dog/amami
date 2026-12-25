import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const RotateIcon = (props: IconProps) => (
  <IconBase
    data-testid="rotate-icon"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M4.25 9.25C5.38 5.9 8.42 3.5 12 3.5C16.69 3.5 20.5 7.31 20.5 12C20.5 16.69 16.69 20.5 12 20.5C8.28 20.5 5.12 18.11 3.96 14.75" />
    <path d="M3.75 4.75V9.25H8.25" />
  </IconBase>
);
