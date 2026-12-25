import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ExternalLinkIcon = (props: IconProps) => (
  <IconBase
    height="18px"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    width="18px"
    {...props}
  >
    <path d="M8.25 3.75H5C3.89543 3.75 3 4.64543 3 5.75V13C3 14.1046 3.89543 15 5 15H12.25C13.3546 15 14.25 14.1046 14.25 13V9.75" />
    <path d="M11.25 3H15V6.75M14.75 3.25L8.75 9.25" />
  </IconBase>
);
