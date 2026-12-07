import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ChevronUpIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-450)" viewBox="0 0 18 18" width="18px" height="18px" {...props}>
    <path
      d="M4.5 11.25L9 6.75L13.5 11.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
