import { type PropsWithChildren, type ReactNode } from "react";

import { Card, IconTile, cn } from "../web-ui";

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
  <Card.Root
    as={Component}
    className={cn(
      highlighted ? "rounded-xl border border-primary/50 bg-surface" : `
        rounded-xl bg-surface/60
      `,
      className
    )}
    unstyled
  >
    <Card.Body className="p-6" unstyled>
      {children}
    </Card.Body>
  </Card.Root>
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
    <IconTile
      className={
        iconTone === "accent" ? "bg-primary/10 text-primary-light" : `
          bg-surface-raised/60 text-text
        `
      }
    >
      {icon}
    </IconTile>
    <div className="flex-1 min-inline-0">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-text">{title}</h3>
        {action}
      </div>
      {subtitle && <p className="mbs-2 text-sm/normal text-text-muted">{subtitle}</p>}
    </div>
  </div>
);
