import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const CoinIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-gray-450)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="5" />
    <path d="M12 9.75V14.25" />
  </IconBase>
);
