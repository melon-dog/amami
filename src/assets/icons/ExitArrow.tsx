import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ExitArrowIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M14.75 3.25V14.75" />
    <path d="M3.25 9H12M12 9L8.75 5.75M12 9L8.75 12.25" />
  </IconBase>
);
