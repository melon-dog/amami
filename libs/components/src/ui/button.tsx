import {
  type ButtonHTMLAttributes,
  type ComponentPropsWithoutRef,
  type ReactNode,
  forwardRef,
} from "react";

import { Spinner } from "./primitives";
import { cn } from "./utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "plain"
  | "tertiary"
  | "warning"
  | "warningOutline"
  | "ghost"
  | "outline"
  | "specialCTA"
  | "CTAWithIcon"
  | "popover"
  | "unstyled";

export type ButtonSize = "xs" | "sm" | "md" | "lg";

const baseClasses =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default";

const sizeClasses: Record<ButtonSize, string> = {
  xs: "h-6 min-w-6 px-2 text-xs",
  sm: "h-8 min-w-8 px-3 text-sm",
  md: "h-[38px] min-w-[38px] px-4 text-sm",
  lg: "h-12 min-w-12 px-4 text-base",
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "rounded-md border border-primary/50 bg-primary/12 text-primary hover:border-primary hover:bg-primary/20 disabled:border-border disabled:bg-transparent disabled:text-text-subtle",
  secondary:
    "rounded-md border border-border-strong bg-surface-raised text-text hover:border-text-subtle hover:bg-surface disabled:text-text-subtle",
  tertiary:
    "rounded-md border border-border bg-transparent text-text-muted hover:border-border-strong hover:bg-surface-raised hover:text-text disabled:text-text-subtle",
  plain: "bg-transparent p-0 text-text-muted hover:text-text",
  warning:
    "rounded-md border border-warning/50 bg-warning/12 text-warning hover:border-warning hover:bg-warning/20 disabled:border-border disabled:bg-transparent disabled:text-text-subtle",
  warningOutline:
    "rounded-md border border-warning/50 bg-warning/12 text-warning hover:border-warning hover:bg-warning/20 disabled:border-border disabled:bg-transparent disabled:text-text-subtle",
  ghost: "rounded-md bg-transparent text-text-muted hover:bg-surface-raised hover:text-text disabled:text-text-subtle",
  outline:
    "rounded-md border border-border-strong bg-transparent text-text hover:border-text-muted hover:bg-surface-raised disabled:text-text-subtle",
  specialCTA: "bg-transparent p-0 text-primary hover:text-primary-light disabled:text-text-subtle",
  CTAWithIcon:
    "gap-0! font-normal! bg-transparent px-[7px] py-2 text-text-muted stroke-text-subtle hover:text-primary hover:stroke-primary disabled:text-text-subtle",
  popover:
    "h-8 w-full justify-start gap-2 rounded-md bg-transparent px-2.5 text-sm text-text-muted stroke-text-subtle hover:bg-surface-highlight hover:text-text hover:stroke-text disabled:text-text-subtle",
  unstyled: "border-0 bg-transparent p-0",
};

const isCustomSized = (variant: ButtonVariant) =>
  ["specialCTA", "CTAWithIcon", "popover", "unstyled"].includes(variant);

const getButtonClassName = ({
  className,
  size = "md",
  unstyled = false,
  variant = "primary",
}: {
  className?: string;
  size?: ButtonSize;
  unstyled?: boolean;
  variant?: ButtonVariant;
}) => {
  const resolvedVariant = unstyled ? "unstyled" : variant;

  return cn(
    baseClasses,
    !isCustomSized(resolvedVariant) && sizeClasses[size],
    variantClasses[resolvedVariant],
    className
  );
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: ReactNode;
  unstyled?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    className,
    disabled,
    leftIcon,
    loading = false,
    loadingText,
    rightIcon,
    size = "md",
    type = "button",
    unstyled = false,
    variant = "primary",
    ...props
  },
  ref
) {
  return (
    <button
      className={getButtonClassName({ className, size, unstyled, variant })}
      disabled={disabled || loading}
      ref={ref}
      type={type}
      {...props}
    >
      {loading ? (
        <>
          <Spinner />
          {loadingText}
        </>
      ) : (
        <>
          {leftIcon}
          {children}
          {rightIcon}
        </>
      )}
    </button>
  );
});

export interface ButtonLinkProps extends ComponentPropsWithoutRef<"a"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  unstyled?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  {
    children,
    className,
    leftIcon,
    rightIcon,
    size = "md",
    unstyled = false,
    variant = "primary",
    ...props
  },
  ref
) {
  return (
    <a
      className={getButtonClassName({ className, size, unstyled, variant })}
      ref={ref}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </a>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, "leftIcon" | "rightIcon" | "children"> {
  "aria-label": string;
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { size = "md", variant = "ghost", ...props },
  ref
) {
  return <Button ref={ref} size={size} variant={variant} {...props} />;
});
