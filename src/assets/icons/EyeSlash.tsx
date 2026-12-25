import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const EyeSlashIcon = ({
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
    <path d="M2.5 2.5L15.5 15.5" />
    <path d="M7.41 7.41C6.99 7.82 6.75 8.38 6.75 9C6.75 10.24 7.76 11.25 9 11.25C9.62 11.25 10.18 11.01 10.59 10.59" />
    <path d="M4.85 4.95C3.43 5.89 2.32 7.31 1.75 9C2.75 12.2 5.55 14.25 9 14.25C10.5 14.25 11.88 13.81 13.05 13.05" />
    <path d="M8.15 3.8C8.43 3.77 8.71 3.75 9 3.75C12.45 3.75 15.25 5.8 16.25 9C15.98 9.86 15.56 10.63 15.02 11.28" />
  </IconBase>
);
