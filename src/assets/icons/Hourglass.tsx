import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const HourglassIcon = (props: IconProps) => (
  <IconBase
    height="18px"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    width="18px"
    {...props}
  >
    <path
      className="stroke-warning"
      d="M3 2.25H15M3 15.75H15M4 2.25C4 4.25 4.85 5.95 6.35 7.05L11.65 10.95C13.15 12.05 14 13.75 14 15.75M14 2.25C14 4.25 13.15 5.95 11.65 7.05L6.35 10.95C4.85 12.05 4 13.75 4 15.75"
    />
  </IconBase>
);
