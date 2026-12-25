import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const EditAccountIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <circle cx="11" cy="7" r="3.75" />
    <path d="M4 20.5C4 16.9101 7.13401 14 11 14C11.4 14 11.79 14.03 12.17 14.09" />
    <path d="M13 20.5L13.45 18.25L17.9 13.8C18.45 13.25 19.35 13.25 19.9 13.8C20.45 14.35 20.45 15.25 19.9 15.8L15.45 20.25L13 20.5Z" />
  </IconBase>
);
