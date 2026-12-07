import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ExitArrowIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-450)" viewBox="0 0 18 18" {...props}>
    <path
      d="M15 3V15M3 9H12M12 9L9 6M12 9L9 12"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
