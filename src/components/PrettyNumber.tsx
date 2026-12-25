import { type ComponentProps } from "react";
import { cn } from "@amami/components";

const splitNumber = (num: string) => {
  const [integer, decimal] = num.split(".");
  return { integer, decimal };
};

export const PrettyNumber = ({
  number,
  size = "md",
  className,
  ...props
}: { number: string; size?: "sm" | "md" | "lg" } & ComponentProps<"div">) => {
  const intSize = size === "lg" ? "lg" : size === "sm" ? "sm" : "md";
  const fractionSize = size === "lg" ? "md" : size === "sm" ? "xs" : "sm";

  const { integer, decimal } = splitNumber(number);

  return (
    <div data-testid="pretty-number" {...props} className={cn("flex items-end", className)}>
      <p className={`
        font-semibold
        ${intSize === "lg" ? "text-lg" : intSize === "sm" ? "text-sm" : `
          text-base
        `}
      `}>{integer}</p>
      {decimal && (
        <p
          className={`
            truncate font-semibold
            ${fractionSize === "md" ? "text-base" : fractionSize === "sm" ? `
              text-sm
            ` : `text-xs`}
          `}
        >
          .{decimal}
        </p>
      )}
    </div>
  );
};
