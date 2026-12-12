import { type ComponentProps, type ReactNode } from "react";

/**
 * Label/value row shared by the side views: the label sits on the left in
 * muted gray and the value aligns to the right, separated by a bottom border.
 */
export const DetailRow = ({
  label,
  value,
  className,
  ...props
}: { label: string; value: ReactNode } & ComponentProps<"div">) => (
  <div
    data-testid={label}
    {...props}
    className={`
      flex items-center justify-between gap-4 border-be border-gray-800 py-3
      ${className ?? ""}
    `}
  >
    <h2 className="text-sm text-gray-400">{label}</h2>
    <div className="
      flex items-center gap-3 text-sm font-medium text-white min-inline-0
    ">{value}</div>
  </div>
);
