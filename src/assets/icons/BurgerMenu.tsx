import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const BurgerMenuIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-450)" viewBox="0 0 24 24" {...props}>
    <path
      d="M4 6H20M4 12H20M4 18H20"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
