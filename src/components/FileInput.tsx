import { type ComponentProps } from "react";
import { Input } from "@amami/components";

/** Native file input whose selector is styled as a button. */
export const FileInput = ({ className, ...props }: ComponentProps<typeof Input>) => (
  <Input
    className={`
      p-0.5 text-sm text-text-muted
      file:me-3 file:cursor-pointer file:rounded-md file:border
      file:border-border-strong file:bg-transparent file:px-4 file:py-2 file:text-sm
      file:font-semibold file:text-text
      hover:file:bg-surface-raised
      ${className ?? ""}
    `}
    variant="unstyled"
    {...props}
  />
);
