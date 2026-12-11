import { type ComponentProps, memo } from "react";
import { Card, cn } from "@amami/components";

import { JsonBlock } from "./JsonBlock";

// Wrapper for any JavaScript value
export const JsValueWrap = memo(function JsValueWrap({
  value,
  space = 2,
  className,
  ...props
}: { value: any; space?: number } & ComponentProps<typeof Card.Root>) {
  return (
    <Card.Root {...props} className={cn("rounded-[5px] bg-gray-700", className)}>
      <Card.Body>
        <JsonBlock space={space} value={value} />
      </Card.Body>
    </Card.Root>
  );
});
