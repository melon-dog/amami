import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const DoubleCheckmarkIcon = (props: IconProps) => (
  <IconBase stroke="var(--color-gray-450)" viewBox="0 0 24 24" {...props}>
    <path
      d="M4 14L9 19L20 8M6 8.88889L9.07692 12L16 5"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
