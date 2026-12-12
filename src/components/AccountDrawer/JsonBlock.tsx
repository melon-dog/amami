import { cn } from "@amami/components";

import { JsonHighlight } from "./JsonHighlight";

/** Syntax-highlighted JSON on a plain <pre>, without any surrounding card. */
export const JsonBlock = ({
  value,
  space = 2,
  className,
}: {
  value: unknown;
  space?: number;
  className?: string;
}) => (
  <pre className={cn("text-xs/4.5 whitespace-pre-wrap", className)}>
    <JsonHighlight json={JSON.stringify(value, null, space)} />
  </pre>
);
