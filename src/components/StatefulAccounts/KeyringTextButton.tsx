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
        focus-visible:outline-green
        disabled:cursor-default disabled:text-text-subtle
      `,
      tone === "positive"
        ? `
          text-green-light
          hover:bg-green/10
        `
        : `
          text-orange-light
          hover:bg-orange/10
        `,
      className
    )}
    type={type}
    {...props}
  />
);
