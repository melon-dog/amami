import { cn } from "@amami/components";

const TONE_CLASSES = {
  neutral: "border-border-strong text-text-muted",
  default: "border-success/60 bg-success/10 text-success-light",
} as const;

export type KeyringBadgeTone = keyof typeof TONE_CLASSES;

export const KeyringBadge = ({
  children,
  tone = "neutral",
}: {
  children: string;
  tone?: KeyringBadgeTone;
}) => (
  <span
    className={cn(
      "ms-2 rounded-sm border px-1 text-xs uppercase",
      TONE_CLASSES[tone]
    )}
  >
    {children}
  </span>
);
