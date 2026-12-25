import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const TrashIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.35"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M3 4.5H15" />
    <path d="M6.25 4.5L6.65 3.1C6.83 2.59 7.31 2.25 7.85 2.25H10.15C10.69 2.25 11.17 2.59 11.35 3.1L11.75 4.5" />
    <path d="M4.5 4.5V13.5C4.5 14.74 5.51 15.75 6.75 15.75H11.25C12.49 15.75 13.5 14.74 13.5 13.5V4.5" />
    <path d="M7.5 7.5V12.5M10.5 7.5V12.5" />
  </IconBase>
);
