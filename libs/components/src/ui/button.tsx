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
  | "solid"
  | "secondary"
  | "surface"
  | "plain"
  | "tertiary"
  | "warning"
  | "primaryGhost"
  | "ghost"
  | "outline"
  | "circle"
  | "circle_without_color"
  | "circle_without_hover_color"
  | "specialCTA"
  | "CTAWithIcon"
  | "popover"
  | "socialLogin"
  | "unstyled";

export type ButtonSize = "xs" | "sm" | "md" | "lg";

const baseClasses =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:cursor-not-allowed";

const sizeClasses: Record<ButtonSize, string> = {
  xs: "h-6 min-w-6 px-2 text-xs",
  sm: "h-8 min-w-8 px-3 text-sm",
  md: "h-[38px] min-w-[38px] px-4 text-sm",
  lg: "h-12 min-w-12 px-4 text-base",
};

const circleSizeClasses: Record<ButtonSize, string> = {
  xs: "size-6",
  sm: "size-8",
  md: "size-[38px]",
  lg: "size-12",
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "rounded-md bg-blue text-white hover:bg-blue-light disabled:bg-gray-500 disabled:text-gray-450",
  solid:
    "rounded-md bg-blue text-white hover:bg-blue-light disabled:bg-gray-500 disabled:text-gray-450",
  secondary:
    "rounded-md border border-green text-white hover:bg-green disabled:border-gray-500 disabled:text-gray-450",
  tertiary:
    "rounded-md border border-gray-500 bg-transparent hover:border-gray-600 hover:bg-gray-600 disabled:text-gray-450",
  surface:
    "rounded-md border border-gray-500 bg-transparent hover:border-gray-600 hover:bg-gray-600 disabled:text-gray-450",
  plain: "bg-transparent p-0 hover:bg-transparent",
  warning:
    "rounded-md bg-orange text-white hover:bg-orange-light disabled:bg-gray-500 disabled:text-gray-450",
  primaryGhost: "bg-transparent text-green hover:text-green-light disabled:text-gray-450",
  ghost: "rounded-md bg-transparent hover:bg-gray-800 disabled:text-gray-450",
  outline:
    "rounded-md border border-gray-500 bg-transparent hover:border-gray-600 hover:bg-gray-600 disabled:text-gray-450",
  circle:
    "rounded-full bg-gray-600 text-gray-300 hover:bg-gray-500 hover:text-green disabled:bg-gray-700 disabled:text-gray-450",
  circle_without_color:
    "rounded-full bg-gray-600 text-white hover:bg-gray-500 hover:text-green disabled:bg-gray-700 disabled:text-gray-450",
  circle_without_hover_color:
    "rounded-full bg-gray-600 text-white hover:bg-gray-500 disabled:bg-gray-700 disabled:text-gray-450",
  specialCTA: "bg-transparent p-0 text-green-light hover:text-green disabled:text-gray-450",
  CTAWithIcon:
    "gap-0! font-normal! bg-transparent px-[7px] py-2 text-gray-300 stroke-gray-450 hover:text-green hover:stroke-green disabled:text-gray-450",
  popover:
    "h-6 w-full justify-end bg-transparent p-0 text-sm text-gray-300 stroke-gray-450 hover:text-green hover:stroke-green disabled:text-gray-450",
  socialLogin:
    "size-12 rounded-full border-0 bg-white p-0 text-black hover:bg-gray-600 hover:text-white disabled:bg-gray-600 disabled:text-white",
  unstyled: "border-0 bg-transparent p-0",
};

const isCustomSized = (variant: ButtonVariant) =>
  [
    "circle",
    "circle_without_color",
    "circle_without_hover_color",
    "specialCTA",
    "CTAWithIcon",
    "popover",
    "socialLogin",
    "unstyled",
  ].includes(variant);

const isCircle = (variant: ButtonVariant) =>
  ["circle", "circle_without_color", "circle_without_hover_color", "socialLogin"].includes(variant);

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
    isCircle(resolvedVariant) && circleSizeClasses[size],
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
  { size = "md", variant = "circle", ...props },
  ref
) {
  return <Button ref={ref} size={size} variant={variant} {...props} />;
});
