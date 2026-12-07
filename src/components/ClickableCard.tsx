import { type ComponentProps, type PropsWithChildren } from "react";
import { Card } from "@amami/components";

import { ChevronRightIcon } from "../assets/icons";

export const ClickableCard = ({
  onClick,
  children,
  isSelected,
  ...props
}: PropsWithChildren<
  { onClick?: () => void; isSelected: boolean } & ComponentProps<typeof Card.Root>
>) => (
  <Card.Root
    onClick={onClick}
    {...props}
    className="
      mbe-2.5 flex flex-col justify-center rounded-lg border bg-gray-900 p-6
      text-gray-200 block-16.5
      hover:border-gray-500 hover:bg-gray-800
    "
    style={{
      borderColor: isSelected ? ` ${"var(--color-orange-light)"}` : "transparent",
      cursor: onClick ? "pointer" : undefined,
    }}
  >
    <Card.Body className="p-0!">{children}</Card.Body>
  </Card.Root>
);

export const SettingsCardWithDrawerIcon = ({
  left,
  isSelected,
  onClick,
  className,
}: {
  left: string;
  isSelected: boolean;
  onClick?: () => void;
  className?: string;
}) => (
  <ClickableCard className={className} isSelected={isSelected} onClick={onClick}>
    <div className="flex items-center block-full">
      <div className="flex items-center justify-between inline-full">
        <h2 className="text-sm leading-[1.2] font-semibold">{left}</h2>
        <ChevronRightIcon className="block-4 inline-4" />
      </div>
    </div>
  </ClickableCard>
);
