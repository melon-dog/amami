import { type ReactElement } from "react";

export const AccountDrawerActionButton = ({
  icon,
  label,
  onClick,
  disabled = false,
  hint,
  compact = false,
  testId = "account-drawer-cta-button",
}: {
  label: string;
  icon: ReactElement;
  onClick: () => void;
  disabled?: boolean;
  hint?: string;
  compact?: boolean;
  testId?: string;
}) => (
  <button
    className={`
      group flex items-center justify-center gap-2 rounded-lg text-text
      transition-colors min-inline-0
      hover:text-primary
      focus-visible:outline-2 focus-visible:outline-offset-2
      focus-visible:outline-primary
      disabled:pointer-events-none disabled:opacity-50
      ${compact ? "shrink-0 px-2 py-1" : "flex-1 px-1 py-2"}
    `}
    data-testid={testId}
    disabled={disabled}
    onClick={onClick}
    title={disabled ? hint : undefined}
    type="button"
  >
    <span className="
      shrink-0 text-text-muted transition-colors
      group-hover:text-primary
    ">
      {icon}
    </span>
    <span className="text-xs font-medium">{label}</span>
  </button>
);
