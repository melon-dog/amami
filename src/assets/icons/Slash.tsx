import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const SlashIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-gray-450)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M15.5 3.5L8.5 20.5" />
  </IconBase>
);
