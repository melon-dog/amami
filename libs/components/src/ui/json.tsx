import { type ComponentPropsWithoutRef, memo, useMemo } from "react";

import { cn } from "./utils";

type JsonTokenType =
  | "key"
  | "string"
  | "number"
  | "boolean"
  | "null"
  | "punctuation"
  | "plain";

export type JsonToken = {
  type: JsonTokenType;
  value: string;
  start: number;
};

const TOKEN_PATTERN =
  /"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\b(?:true|false|null)\b|[{}[\],:]/g;

const TOKEN_CLASS_NAMES: Partial<Record<JsonTokenType, string>> = {
  key: "text-text",
  string: "text-syntax-string",
  number: "text-syntax-number",
  boolean: "text-syntax-boolean",
  null: "text-text-subtle",
};

const isKey = (json: string, end: number) => {
  let index = end;

  while (index < json.length && /\s/.test(json[index])) {
    index++;
  }

  return json[index] === ":";
};

const getTokenType = (json: string, value: string, end: number): JsonTokenType => {
  if (value.startsWith('"')) {
    return isKey(json, end) ? "key" : "string";
  }

  if (value === "null") {
    return "null";
  }

  if (value === "true" || value === "false") {
    return "boolean";
  }

  if ("{}[],:".includes(value)) {
    return "punctuation";
  }

  return "number";
};

export const tokenizeJson = (json: string): JsonToken[] => {
  const tokens: JsonToken[] = [];
  let lastIndex = 0;

  for (const match of json.matchAll(TOKEN_PATTERN)) {
    const start = match.index;
    const value = match[0];

    if (start > lastIndex) {
      tokens.push({ type: "plain", value: json.slice(lastIndex, start), start: lastIndex });
    }

    tokens.push({
      type: getTokenType(json, value, start + value.length),
      value,
      start,
    });
    lastIndex = start + value.length;
  }

  if (lastIndex < json.length) {
    tokens.push({ type: "plain", value: json.slice(lastIndex), start: lastIndex });
  }

  return tokens;
};

export const JsonHighlight = memo(function JsonHighlight({ json = "" }: { json?: string }) {
  const tokens = useMemo(() => tokenizeJson(json), [json]);

  return tokens.map(({ start, type, value }) => {
    const className = TOKEN_CLASS_NAMES[type];

    return className ? (
      <span className={className} key={start}>
        {value}
      </span>
    ) : (
      value
    );
  });
});

export type JsonMaxHeight = "none" | "sm" | "md" | "lg";

const JSON_MAX_HEIGHT_CLASSES: Record<JsonMaxHeight, string | undefined> = {
  none: undefined,
  sm: "max-block-50",
  md: "max-block-72",
  lg: "max-block-100",
};

/** Scroll container with the shared JSON max-height scale. */
export const JsonFrame = ({
  children,
  className,
  maxHeight = "none",
  ...props
}: ComponentPropsWithoutRef<"div"> & { maxHeight?: JsonMaxHeight }) => (
  <div
    className={cn("overflow-y-auto", JSON_MAX_HEIGHT_CLASSES[maxHeight], className)}
    {...props}
  >
    {children}
  </div>
);

/** Syntax-highlighted JSON, either from a raw string or a JavaScript value. */
export const JsonViewer = memo(function JsonViewer({
  className,
  json,
  space = 2,
  value,
  ...props
}: Omit<ComponentPropsWithoutRef<"pre">, "children"> & {
  json?: string;
  space?: number;
  value?: unknown;
}) {
  const text = json ?? JSON.stringify(value, null, space);

  return (
    <pre className={cn("text-xs/4.5 whitespace-pre-wrap", className)} {...props}>
      <JsonHighlight json={text} />
    </pre>
  );
});
