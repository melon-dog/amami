import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const XMarkIcon = (props: IconProps) => (
  <IconBase
    defaultSize="md"
    stroke="var(--color-text-subtle)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 18 18"
    {...props}
  >
    <path
      d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5"
      data-testid="xmark-icon-path"
    />
  </IconBase>
);
