import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const SlashIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-450)" viewBox="0 0 24 24" {...props}>
    <path
      d="M16 3L8 21"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
