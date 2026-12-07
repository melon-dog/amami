import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ChevronDownIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-450)" viewBox="0 0 18 18" width="18px" height="18px" {...props}>
    <path
      d="M4.5 6.75L9 11.25L13.5 6.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
