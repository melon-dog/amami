import { cn } from "@amami/components";
import { type ButtonHTMLAttributes } from "react";

export const KeyringTextButton = ({
  tone,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone: "positive" | "destructive";
}) => (
  <button
    className={cn(
      `
        inline-flex items-center justify-center gap-1 rounded-sm px-2 py-1
        text-xs font-semibold transition-colors
        focus-visible:outline-2 focus-visible:outline-offset-2
        focus-visible:outline-primary
        disabled:cursor-default disabled:text-text-subtle
      `,
      tone === "positive"
        ? `
          text-success-light
          hover:bg-success/10
        `
        : `
          text-danger-light
          hover:bg-danger/10
        `,
      className
    )}
    type={type}
    {...props}
  />
);
