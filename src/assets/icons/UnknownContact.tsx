import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const UnknownContactIcon = (props: IconProps) => (
  <IconBase
    data-testid="unknown-contact-icon"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.35"
    viewBox="0 0 18 18"
    {...props}
  >
    <circle cx="8.25" cy="5.35" r="2.85" />
    <path d="M3.15 15.5C3.15 12.71 5.44 10.45 8.25 10.45C8.55 10.45 8.84 10.48 9.12 10.53" />
    <path d="M12 11.2C12.16 10.56 12.74 10.1 13.42 10.1C14.23 10.1 14.88 10.75 14.88 11.55C14.88 12.36 14.15 12.65 13.42 13.38" />
    <path d="M13.42 15.5H13.43" />
  </IconBase>
);
