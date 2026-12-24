import {
  Card,
  JsonFrame,
  type JsonMaxHeight,
  JsonViewer,
  cn,
} from "@amami/components";
import { type ComponentProps, memo } from "react";

// Wrapper for any JavaScript value
export const JsValueWrap = memo(function JsValueWrap({
  value,
  space = 2,
  maxHeight = "sm",
  className,
  ...props
}: {
  value: unknown;
  space?: number;
  maxHeight?: JsonMaxHeight;
} & ComponentProps<typeof Card.Root>) {
  return (
    <Card.Root {...props} className={cn("rounded-[5px] bg-surface-raised", className)}>
      <Card.Body>
        <JsonFrame maxHeight={maxHeight}>
          <JsonViewer space={space} value={value} />
        </JsonFrame>
      </Card.Body>
    </Card.Root>
  );
});
