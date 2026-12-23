import { Textarea, cn } from "@amami/components";
import { type ComponentProps } from "react";

/** Editable JSON field: no native resize handle, grows up to a max height. */
export const JsonInput = ({ className, ...props }: ComponentProps<typeof Textarea>) => (
  <Textarea
    className={cn(
      `
        resize-none font-mono text-xs field-sizing-content max-block-72
        min-block-32
      `,
      className
    )}
    {...props}
  />
);
