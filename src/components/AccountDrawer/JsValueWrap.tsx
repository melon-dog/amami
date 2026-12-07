import { type ComponentProps, memo } from "react";
import { Card } from "@amami/components";

import { JsonHighlight } from "./JsonHighlight";

// Wrapper for any JavaScript value
export const JsValueWrap = memo(function JsValueWrap({
  value,
  space = 2,
  ...props
}: { value: any; space?: number } & ComponentProps<typeof Card.Root>) {
  return (
    <Card.Root {...props} className="rounded-[5px] bg-gray-700">
      <Card.Body>
        <pre
          style={{
            whiteSpace: "pre-wrap",
            fontSize: "12px",
            lineHeight: "18px",
          }}
        >
          <JsonHighlight json={JSON.stringify(value, null, space)} />
        </pre>
      </Card.Body>
    </Card.Root>
  );
});
