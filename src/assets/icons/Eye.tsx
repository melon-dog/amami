import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const EyeIcon = ({
  color,
  ...props
}: Omit<IconProps, "color"> & { color?: string }) => (
  <IconBase
    stroke={color ?? "var(--color-text-subtle)"}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
    {...props}
  >
    <circle cx="9" cy="9" r="2.25" />
    <path d="M1.75 9C2.75 5.8 5.55 3.75 9 3.75C12.45 3.75 15.25 5.8 16.25 9C15.25 12.2 12.45 14.25 9 14.25C5.55 14.25 2.75 12.2 1.75 9Z" />
  </IconBase>
);
