import { Button } from "@amami/components";
import { type ReactNode } from "react";

/** Outlined action button of the home account list. */
export const AccountListActionButton = ({
  icon,
  label,
  onClick,
  testId,
}: {
  icon: ReactNode;
  label: ReactNode;
  onClick: () => void;
  testId?: string;
}) => (
  <Button
    className="
      border border-dashed border-gray-500 bg-black block-22.5 inline-full
    "
    data-testid={testId}
    onClick={onClick}
    variant="outline"
  >
    <p className="flex items-center gap-1 text-sm font-normal text-gray-400">
      {icon}
      {label}
    </p>
  </Button>
);
