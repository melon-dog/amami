import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const DiamondIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M7.35 3.5H16.65C17.05 3.5 17.42 3.7 17.65 4.03L20.72 8.48C20.99 8.87 20.97 9.39 20.67 9.76L12.62 19.95C12.3 20.35 11.7 20.35 11.38 19.95L3.33 9.76C3.03 9.39 3.01 8.87 3.28 8.48L6.35 4.03C6.58 3.7 6.95 3.5 7.35 3.5Z" />
    <path d="M3.25 9.15H20.75" />
    <path d="M12 3.5L8.25 9.15L12 20.2L15.75 9.15L12 3.5Z" />
  </IconBase>
);
