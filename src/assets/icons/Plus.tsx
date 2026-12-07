import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const PlusIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-300)" viewBox="0 0 24 24" {...props}>
    <path
      d="M4 12H20M12 4V20"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
