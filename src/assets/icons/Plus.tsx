import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const PlusIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-gray-300)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.6"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M4.5 12H19.5M12 4.5V19.5" />
  </IconBase>
);
