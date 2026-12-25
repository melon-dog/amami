import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const DocumentIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M14 3.5H7.5C6.11929 3.5 5 4.61929 5 6V18C5 19.3807 6.11929 20.5 7.5 20.5H16.5C17.8807 20.5 19 19.3807 19 18V8.5L14 3.5Z" />
    <path d="M13.75 3.5V7.25C13.75 8.07843 14.4216 8.75 15.25 8.75H19" />
    <path d="M8.5 10H11.5M8.5 13.25H15.5M8.5 16.5H15.5" />
  </IconBase>
);
