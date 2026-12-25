import { cn } from "@amami/components";
import { type ComponentProps } from "react";

/** Titled panel shared by settings and help sections. */
export const SectionCard = ({
  children,
  className,
  title,
  ...props
}: ComponentProps<"div"> & { title: string }) => (
  <div {...props} className={cn("mbe-6 max-inline-137.5", className)}>
    <h2 className="
      mbe-2 text-xs font-semibold tracking-widest text-text-subtle uppercase
    ">
      {title}
    </h2>
    <div className="overflow-hidden rounded-lg bg-card/90 shadow-xs">{children}</div>
  </div>
);
