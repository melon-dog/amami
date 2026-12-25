import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const LinkIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M9.5 14.5L14.5 9.5" />
    <path d="M11 6.5L13.25 4.25C14.91 2.59 17.59 2.59 19.25 4.25C20.91 5.91 20.91 8.59 19.25 10.25L17 12.5" />
    <path d="M7 11.5L4.75 13.75C3.09 15.41 3.09 18.09 4.75 19.75C6.41 21.41 9.09 21.41 10.75 19.75L13 17.5" />
  </IconBase>
);
