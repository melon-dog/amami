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
  return <div className={cn("rounded-lg bg-gray-800", className)} ref={ref} {...props} />;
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
      absolute z-20 ms-0 overflow-x-hidden rounded-lg border border-gray-500
      bg-gray-700 p-2.5 inline-full max-block-32.5
    `,
    variant === "onboardingNotice" && "[&>li::marker]:text-gray-400",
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

const TableRoot = forwardRef<
  HTMLTableElement,
  HTMLAttributes<HTMLTableElement> & { variant?: string }
>(function TableRoot({ className, variant: _variant, ...props }, ref) {
  return (
    <table
      className={cn("border-collapse text-start text-sm inline-full", className)}
      ref={ref}
      {...props}
    />
  );
});

const TableScrollArea = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function TableScrollArea({ className, ...props }, ref) {
    return <div className={cn("overflow-x-auto inline-full", className)} ref={ref} {...props} />;
  }
);

const TableBody = forwardRef<HTMLTableSectionElement, HTMLAttributes<HTMLTableSectionElement>>(
  function TableBody({ className, ...props }, ref) {
    return <tbody className={cn(className)} ref={ref} {...props} />;
  }
);

const TableRow = forwardRef<HTMLTableRowElement, HTMLAttributes<HTMLTableRowElement>>(
  function TableRow({ className, ...props }, ref) {
    return <tr className={cn("border-be border-gray-700", className)} ref={ref} {...props} />;
  }
);

const TableCell = forwardRef<HTMLTableCellElement, HTMLAttributes<HTMLTableCellElement>>(
  function TableCell({ className, ...props }, ref) {
    return <td className={cn("px-2 py-4", className)} ref={ref} {...props} />;
  }
);

export const Table = {
  Root: TableRoot,
  ScrollArea: TableScrollArea,
  Body: TableBody,
  Row: TableRow,
  Cell: TableCell,
};

const AlertRoot = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function AlertRoot(
  { className, ...props },
  ref
) {
  return (
    <div
      className={cn("flex items-center px-7.5 py-2 inline-full", className)}
      ref={ref}
      role="alert"
      {...props}
    />
  );
});

const AlertDescription = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function AlertDescription({ className, ...props }, ref) {
    return <div className={cn("text-sm", className)} ref={ref} {...props} />;
  }
);

export const Alert = {
  Root: AlertRoot,
  Description: AlertDescription,
};
