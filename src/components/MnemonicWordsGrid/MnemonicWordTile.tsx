import { cn } from "@amami/components";
import { type ReactNode } from "react";

import { MnemonicWordIndex } from "../Onboarding/MnemonicWordIndex";

export const MnemonicWordTile = ({
  children,
  className,
  index,
  indexClassName,
}: {
  children: ReactNode;
  className?: string;
  index: number;
  indexClassName?: string;
}) => (
  <div
    className={cn(
      "flex flex-1 rounded-sm border border-border-strong min-inline-max",
      className
    )}
  >
    <MnemonicWordIndex className={indexClassName} index={index} />
    {children}
  </div>
);
