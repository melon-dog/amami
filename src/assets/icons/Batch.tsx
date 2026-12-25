import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const BatchIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M12 3.5L20 8L12 12.5L4 8L12 3.5Z" />
    <path d="M4 12.25L12 16.75L20 12.25" />
    <path d="M4 16.25L12 20.75L20 16.25" />
  </IconBase>
);
