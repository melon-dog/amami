import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const QuantumIcon = (props: IconProps) => (
  <IconBase
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 22 22"
    {...props}
  >
    <ellipse cx="11" cy="11" rx="9" ry="3.5" transform="rotate(-45 11 11)" />
    <ellipse cx="11" cy="11" rx="9" ry="3.5" transform="rotate(45 11 11)" />
    <circle cx="11" cy="11" r="0.5" />
  </IconBase>
);
