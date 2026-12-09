import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const EmailIcon = (props: IconProps) => (
  <IconBase
    data-testid="email-icon"
    fill="black"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M4 4.5C2.89543 4.5 2 5.39543 2 6.5V17.5C2 18.6046 2.89543 19.5 4 19.5H20C21.1046 19.5 22 18.6046 22 17.5V6.5C22 5.39543 21.1046 4.5 20 4.5H4ZM20 8.2L12.53 12.87C12.21 13.07 11.79 13.07 11.47 12.87L4 8.2V6.5L12 11.5L20 6.5V8.2Z" />
  </IconBase>
);
