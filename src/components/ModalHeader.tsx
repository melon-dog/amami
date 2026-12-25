import { Dialog, IconTile, cn } from "@amami/components";
import { type ReactNode } from "react";

const ICON_TONES = {
  neutral: "bg-surface-raised",
  warning: "bg-warning/10",
} as const;

export const ModalHeader = ({
  children,
  className,
  icon,
  iconTone = "neutral",
  subtitle,
  subtitleTestId,
  title,
}: {
  children?: ReactNode;
  className?: string;
  icon: ReactNode;
  iconTone?: keyof typeof ICON_TONES;
  subtitle?: ReactNode;
  subtitleTestId?: string;
  title: string;
}) => (
  <Dialog.Header className={cn("flex items-start gap-3 text-start", className)}>
    <IconTile className={ICON_TONES[iconTone]}>{icon}</IconTile>
    <div className="flex-1 pe-8 min-inline-0">
      <h2 className="font-semibold">{title}</h2>
      {subtitle && (
        <p className="mbs-2 text-sm/normal text-text-muted" data-testid={subtitleTestId}>
          {subtitle}
        </p>
      )}
      {children}
    </div>
  </Dialog.Header>
);
