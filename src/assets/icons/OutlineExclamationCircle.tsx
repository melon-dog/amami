import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const OutlineExclamationCircleIcon = (props: IconProps) => (
  <IconBase
    stroke="var(--color-gray-450)"
    viewBox="0 0 16 16"
    width="16px"
    height="16px"
    {...props}
  >
    <path
      d="M8 5V8.75M8 11H8.0075M14.75 8C14.75 11.7279 11.7279 14.75 8 14.75C4.27208 14.75 1.25 11.7279 1.25 8C1.25 4.27208 4.27208 1.25 8 1.25C11.7279 1.25 14.75 4.27208 14.75 8Z"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
    />
  </IconBase>
);
