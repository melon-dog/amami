import { type ComponentProps } from "react";

import { cn } from "@amami/components";

/** Horizontal steps used by the notices: numbered marker, label and connector. */
export const NoticeSteps = ({
  steps,
  className,
  ...props
}: { steps: string[] } & ComponentProps<"div">) => (
  <div {...props} className={cn("flex items-center", className)}>
    {steps.map((step, index) => (
      <div className="contents" key={step}>
        <div className="flex items-center gap-2">
          <span className="
            flex items-center justify-center rounded-full bg-surface-raised
            font-mono text-xs text-text block-6 inline-6
          ">
            {index + 1}
          </span>
          <span className="
            font-mono text-xs tracking-wide text-text-muted uppercase
          ">
            {step}
          </span>
        </div>
        {index < steps.length - 1 && (
          <div className="mx-3 flex-1 border-bs border-dashed border-border" />
        )}
      </div>
    ))}
  </div>
);
