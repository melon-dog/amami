import { Button, cn } from "@amami/components";
import { type ReactNode } from "react";

/** Action button of the home account list, neutral or highlighted as urgent. */
export const AccountListActionButton = ({
  description,
  icon,
  label,
  onClick,
  testId,
  tone = "default",
}: {
  description?: ReactNode;
  icon?: ReactNode;
  label: ReactNode;
  onClick: () => void;
  testId?: string;
  tone?: "default" | "warning";
}) => (
  <Button
    className={cn(
      "block-22.5 inline-full",
      tone === "default"
        ? "border border-dashed border-gray-500 bg-black"
        : "group relative overflow-hidden border-dashed"
    )}
    data-testid={testId}
    onClick={onClick}
    variant={tone === "warning" ? "warningOutline" : "outline"}
  >
    {tone === "warning" && (
      <span
        aria-hidden="true"
        className="
          pointer-events-none absolute inset-0 animate-pulse bg-orange/15
        "
        data-testid={testId ? `${testId}-pulse` : undefined}
      />
    )}
    <span
      className={cn(
        "relative flex gap-1.5 text-sm font-normal",
        tone === "default"
          ? "items-center text-gray-400"
          : `
            items-center text-center text-orange-light
            group-hover:text-white
          `
      )}
    >
      {description ? (
        <span className="flex flex-col gap-0.5 whitespace-normal">
          <span className="flex items-center justify-center gap-1.5">
            {icon}
            <span className="text-base font-semibold">{label}</span>
          </span>
          <span className="text-xs">{description}</span>
        </span>
      ) : (
        <>
          {icon}
          <span>{label}</span>
        </>
      )}
    </span>
  </Button>
);
