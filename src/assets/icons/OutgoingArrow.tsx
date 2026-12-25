import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const OutgoingArrow = (props: IconProps) => (
  <IconBase
    data-testid="outgoing-arrow-icon"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M5.25 12.75L12.75 5.25M12.75 5.25H6.25M12.75 5.25V11.75" />
  </IconBase>
);
