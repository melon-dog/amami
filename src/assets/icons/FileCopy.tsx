import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const FileCopyIcon = (props: IconProps) => (
  <IconBase
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.35"
    viewBox="0 0 18 18"
    {...props}
  >
    <rect height="9.75" rx="1.75" width="8" x="6.75" y="2.25" />
    <path d="M11.25 12V13.75C11.25 14.7165 10.4665 15.5 9.5 15.5H5C4.0335 15.5 3.25 14.7165 3.25 13.75V7.25C3.25 6.2835 4.0335 5.5 5 5.5H6.75" />
  </IconBase>
);
