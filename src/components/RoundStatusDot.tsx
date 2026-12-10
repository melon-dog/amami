import { cn } from "@amami/components";

export const RoundStatusDot = ({ className }: { className?: string }) => (
  <div className={cn("me-1.25 inline-block rounded-[100%] block-2 inline-2", className)} />
);
