import {
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  cloneElement,
  forwardRef,
  isValidElement,
} from "react";

import { cn } from "./utils";

const CardRoot = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function CardRoot(
  { className, ...props },
  ref
) {
  return <div className={cn("rounded-lg bg-surface-raised border border-border", className)} ref={ref} {...props} />;
});

const CardBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function CardBody(
  { className, ...props },
  ref
) {
  return <div className={cn("p-4", className)} ref={ref} {...props} />;
});

export const Card = {
  Root: CardRoot,
  Body: CardBody,
};

type ListRootProps = HTMLAttributes<HTMLUListElement> & {
  as?: "ul" | "ol";
  variant?: "suggestions" | "onboardingNotice";
};

const ListRoot = forwardRef<HTMLUListElement | HTMLOListElement, ListRootProps>(function ListRoot(
  { as = "ul", className, variant, ...props },
  ref
) {
  const classes = cn(
    "list-none",
    variant === "suggestions" &&
    `
      absolute z-20 ms-0 overflow-x-hidden rounded-lg border border-border
      bg-surface-raised p-2.5 inline-full max-block-32.5 shadow-lg
    `,
    variant === "onboardingNotice" && "[&>li::marker]:text-text-muted",
    className
  );

  if (as === "ol") {
    return <ol className={classes} ref={ref as React.ForwardedRef<HTMLOListElement>} {...props} />;
  }

  return <ul className={classes} ref={ref as React.ForwardedRef<HTMLUListElement>} {...props} />;
});

const ListItem = forwardRef<HTMLLIElement, HTMLAttributes<HTMLLIElement>>(function ListItem(
  { className, ...props },
  ref
) {
  return <li className={cn("flex items-start", className)} ref={ref} {...props} />;
});

type ListIndicatorProps = HTMLAttributes<HTMLSpanElement> & {
  asChild?: boolean;
  children?: ReactNode;
};

const ListIndicator = forwardRef<HTMLSpanElement, ListIndicatorProps>(function ListIndicator(
  { asChild, children, className, ...props },
  ref
) {
  if (asChild && isValidElement(children)) {
    return cloneElement(children as ReactElement<{ className?: string }>, {
      className: cn(
        "inline-flex shrink-0",
        className,
        (children.props as { className?: string }).className
      ),
    });
  }

  return (
    <span className={cn("inline-flex shrink-0", className)} ref={ref} {...props}>
      {children}
    </span>
  );
});

export const List = {
  Root: ListRoot,
  Item: ListItem,
  Indicator: ListIndicator,
};


