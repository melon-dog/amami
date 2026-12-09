import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const ContactIcon = (props: IconProps) => (
  <IconBase
    data-testid="contact-icon"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    {...props}
  >
    <circle cx="9" cy="5.5" r="2.75" />
    <path d="M3.75 15.25C3.75 12.4886 6.10051 10.25 9 10.25C11.8995 10.25 14.25 12.4886 14.25 15.25" />
  </IconBase>
);
