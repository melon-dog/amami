import { cn } from "@amami/components";
import { type ReactNode } from "react";

/**
 * Visually hides its content until hovered or focused. This is a privacy
 * affordance, not a security boundary: the content stays in the DOM.
 */
export const HoverReveal = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <span
    className={cn(
      `
        blur-xs transition-[filter] duration-150
        hover:blur-none
        focus-visible:blur-none
      `,
      className
    )}
  >
    {children}
  </span>
);
