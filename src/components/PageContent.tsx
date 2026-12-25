import { cn } from "@amami/components";
import { type PropsWithChildren, type ReactNode } from "react";

type PageContentProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  header?: ReactNode;
  /** Set to false when a child owns the scroll container (progressive lists). */
  scrollable?: boolean;
};

/**
 * Shared page body: a full-height column with an optional header (filters,
 * actions) and one consistent scroll container.
 */
export const PageContent = ({
  children,
  className,
  contentClassName,
  header,
  scrollable = true,
}: PropsWithChildren<PageContentProps>) => (
  <div className={cn("flex flex-1 flex-col min-block-0", className)}>
    {header}
    <div
      className={cn(
        "flex flex-1 animate-content-in flex-col min-block-0",
        scrollable && "overflow-y-auto pe-6",
        contentClassName
      )}
    >
      {children}
    </div>
  </div>
);
