import { cn } from "@amami/components";
import { type ReactNode } from "react";

/**
 * Visually hides its content until hovered. The blur is painted by an overlay
 * which extends beyond the content box, so it bleeds over the surrounding
 * container instead of being confined to the text. This is a privacy
 * affordance, not a security boundary: the content stays in the DOM.
 */
export const HoverReveal = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <span className={cn("group relative inline-block", className)}>
    {children}
    <span
      aria-hidden="true"
      className="
        pointer-events-none absolute -inset-x-4 -inset-bs-1 -inset-be-3
        backdrop-blur-xs transition-opacity duration-150
        group-hover:opacity-0
      "
      data-testid="hover-reveal-overlay"
    />
  </span>
);
