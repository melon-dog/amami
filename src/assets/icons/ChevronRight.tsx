import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ChevronRightIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-450)" viewBox="0 0 18 18" {...props}>
    <path
      d="M7 14L11.5 9.5L7 5"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
