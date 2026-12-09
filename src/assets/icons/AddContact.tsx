import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const AddContactIcon = (props: IconProps) => (
  <IconBase
    height="18px"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.35"
    viewBox="0 0 18 18"
    width="18px"
    {...props}
  >
    <circle cx="7" cy="5.5" r="2.75" />
    <path d="M2.25 14.75C2.25 12.1266 4.37665 10 7 10C8.02093 10 8.96658 10.3219 9.74121 10.8701" />
    <path d="M13.5 10.25V14.75M11.25 12.5H15.75" />
  </IconBase>
);
