import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const AddAccountIcon = (props: IconProps) => (
  <IconBase
    height="18px"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.35"
    viewBox="0 0 18 18"
    width="18px"
    {...props}
  >
    <path d="M8.5 13.75H4.25C3.14543 13.75 2.25 12.8546 2.25 11.75V5.25C2.25 4.14543 3.14543 3.25 4.25 3.25H13.75C14.8546 3.25 15.75 4.14543 15.75 5.25V8.25" />
    <path d="M2.25 6.5H15.75" />
    <path d="M4.75 10.25H6.75" />
    <path d="M13.5 10.5V15M11.25 12.75H15.75" />
  </IconBase>
);
