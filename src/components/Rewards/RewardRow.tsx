import { type PropsWithChildren, type ReactNode } from "react";

/**
 * Shared layout of a rewards row: icon on the left and content on the right,
 * with a separator between rows.
 */
export const RewardRow = ({
  icon,
  testId,
  children,
}: PropsWithChildren<{ icon: ReactNode; testId: string }>) => (
  <div
    className="
      flex items-center gap-3 border-be border-border py-4 inline-full
      last:border-transparent
    "
    data-testid={testId}
  >
    <div className="
      grid shrink-0 place-items-center rounded-lg bg-surface-raised block-9
      inline-9
    ">
      {icon}
    </div>
    {children}
  </div>
);
