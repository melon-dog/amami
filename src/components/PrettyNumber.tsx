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
}: { number: string; size?: "md" | "lg" } & ComponentProps<"div">) => {
  const intSize = size === "md" ? "md" : "lg";
  const fractionSize = size === "md" ? "sm" : "md";

  const { integer, decimal } = splitNumber(number);

  return (
    <div data-testid="pretty-number" {...props} className={cn("flex items-end", className)}>
      <p className={`
        font-semibold
        ${intSize === "lg" ? "text-lg" : "text-base"}
      `}>{integer}</p>
      {decimal && (
        <p
          className={`
            truncate font-semibold
            ${fractionSize === "md" ? `text-base` : `text-sm`
            }
          `}
        >
          .{decimal}
        </p>
      )}
    </div>
  );
};
