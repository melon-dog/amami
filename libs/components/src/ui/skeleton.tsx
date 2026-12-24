import { type ComponentPropsWithoutRef, forwardRef } from "react";

import { cn } from "./utils";

export const Skeleton = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(
  function Skeleton({ className, ...props }, ref) {
    return (
      <div
        aria-hidden="true"
        className={cn("bg-surface-raised", "motion-safe:animate-pulse", className)}
        ref={ref}
        {...props}
      />
    );
  }
);
