import { cn } from "@amami/components";

const TONE_CLASSES = {
  neutral: "border-gray-500 text-gray-400",
  default: "border-green/60 bg-green/10 text-green-light",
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
      "ms-2 rounded-sm border px-1 text-[10px] uppercase",
      TONE_CLASSES[tone]
    )}
  >
    {children}
  </span>
);
