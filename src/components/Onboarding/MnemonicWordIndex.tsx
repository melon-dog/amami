import { cn } from "@amami/components";

export const MnemonicWordIndex = ({
  index,
  className,
}: {
  index: number;
  className?: string;
}) => (
  <h2
    className={cn(
      `
        me-1.5 shrink-0 text-end font-mono text-sm font-semibold text-text-muted
        inline-4.75
      `,
      className
    )}
  >
    {index + 1}
  </h2>
);
