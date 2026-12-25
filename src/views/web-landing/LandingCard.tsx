import { type PropsWithChildren, type ReactNode } from "react";

import { cn } from "../web-ui";

export const LandingCard = ({
  as: Component = "div",
  children,
  className,
  highlighted = false,
}: PropsWithChildren<{
  as?: "article" | "div";
  className?: string;
  highlighted?: boolean;
}>) => (
  <Component
    className={cn(
      "rounded-xl border bg-surface p-6",
      highlighted ? "border-primary/50" : "border-border",
      className
    )}
  >
    {children}
  </Component>
);

export const LandingCardHeader = ({
  action,
  icon,
  iconTone = "neutral",
  subtitle,
  title,
}: {
  action?: ReactNode;
  icon: ReactNode;
  iconTone?: "accent" | "neutral";
  subtitle?: string;
  title: string;
}) => (
  <div className="flex items-start gap-3 text-start">
    <div
      className={cn(
        `
          flex shrink-0 items-center justify-center rounded-lg block-11
          inline-11
        `,
        iconTone === "accent" ? "bg-primary/10 text-primary-light" : `
          bg-surface-raised text-text
        `
      )}
    >
      {icon}
    </div>
    <div className="flex-1 min-inline-0">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-text">{title}</h3>
        {action}
      </div>
      {subtitle && <p className="mbs-2 text-sm/normal text-text-muted">{subtitle}</p>}
    </div>
  </div>
);
