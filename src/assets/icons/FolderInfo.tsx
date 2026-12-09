import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const FolderInfoIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-gray-400)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 24 24"
    {...props}
  >
    <path d="M3.5 7.5C3.5 6.11929 4.61929 5 6 5H9.4C10.05 5 10.67 5.26 11.12 5.72L12.18 6.78C12.63 7.24 13.25 7.5 13.9 7.5H18C19.3807 7.5 20.5 8.61929 20.5 10V16.5C20.5 17.8807 19.3807 19 18 19H6C4.61929 19 3.5 17.8807 3.5 16.5V7.5Z" />
    <path d="M12 11.25H12.01M12 13.5V16" />
  </IconBase>
);
