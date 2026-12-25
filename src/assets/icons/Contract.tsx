import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ContractIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.35"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M10 2.25H5.5C4.5335 2.25 3.75 3.0335 3.75 4V14C3.75 14.9665 4.5335 15.75 5.5 15.75H12.5C13.4665 15.75 14.25 14.9665 14.25 14V6.5L10 2.25Z" />
    <path d="M9.75 2.25V5.5C9.75 6.05228 10.1977 6.5 10.75 6.5H14.25" />
    <path d="M7.35 9.75L5.85 11.25L7.35 12.75M10.65 9.75L12.15 11.25L10.65 12.75" />
  </IconBase>
);
