import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const DownloadIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 16 16"
    {...props}
  >
    <path d="M8 1.75V10.25M8 10.25L5 7.25M8 10.25L11 7.25" />
    <path d="M1.75 9.75V12.25C1.75 13.3546 2.64543 14.25 3.75 14.25H12.25C13.3546 14.25 14.25 13.3546 14.25 12.25V9.75" />
  </IconBase>
);
