import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const BakerIcon = (props: IconProps) => (
  <IconBase
    data-testid="baker-icon"
    stroke="var(--color-gray-450)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.35"
    viewBox="0 0 18 18"
    {...props}
  >
    <path d="M12.8 2.45C13.15 2.1 13.7 2.1 14.05 2.45L15.55 3.95C15.9 4.3 15.9 4.85 15.55 5.2L5.2 15.55C4.85 15.9 4.3 15.9 3.95 15.55L2.45 14.05C2.1 13.7 2.1 13.15 2.45 12.8L12.8 2.45Z" />
    <path d="M10.45 4.8L13.2 7.55" />
    <path d="M3.75 4.75V7.75M2.25 6.25H5.25" />
    <path d="M7.25 1.75V4.25M6 3H8.5" />
    <path d="M13.75 11.75V14.75M12.25 13.25H15.25" />
  </IconBase>
);
