import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ArrowLeftIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-450)" viewBox="0 0 18 18" {...props}>
    <path
      d="M11.25 4.5L6.75 9L11.25 13.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
