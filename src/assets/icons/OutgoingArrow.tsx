import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const OutgoingArrow = (props: IconProps) => (
  <IconBase
    stroke="var(--color-gray-450)"
    data-testid="outgoing-arrow-icon"
    viewBox="0 0 18 18"
    {...props}
  >
    <path
      d="M5.25 12.75L12.75 5.25M12.75 5.25H6M12.75 5.25V12"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
