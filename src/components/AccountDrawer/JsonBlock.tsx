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
  <pre className={cn("whitespace-pre-wrap text-xs leading-[18px]", className)}>
    <JsonHighlight json={JSON.stringify(value, null, space)} />
  </pre>
);
