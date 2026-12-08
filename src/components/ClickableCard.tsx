import { type ComponentProps, type PropsWithChildren } from "react";
import { Card, Switch, cn } from "@amami/components";

import { ChevronRightIcon } from "../assets/icons";

const CARD_CLASSES = `
  mbe-2.5 rounded-lg border bg-gray-900 p-6 text-gray-200 block-16.5
  hover:bg-gray-800
  motion-safe:transition-[background-color,border-color] motion-safe:duration-150
`;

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
    className={cn(
      "flex flex-col justify-center",
      CARD_CLASSES,
      isSelected ? "border-orange-light" : `
        border-transparent
        hover:border-gray-500
      `,
      onClick && "cursor-pointer"
    )}
  >
    <Card.Body className="p-0!">{children}</Card.Body>
  </Card.Root>
);

export const SettingsSwitchCard = ({
  label,
  ...props
}: Omit<ComponentProps<typeof Switch.Root>, "children"> & { label: string }) => (
  <Switch.Root
    className={cn(
      "inline-flex cursor-pointer items-center justify-between inline-full",
      CARD_CLASSES,
      `
        border-transparent
        hover:border-gray-500
      `
    )}
    {...props}
  >
    <span className="text-sm leading-[1.2] font-semibold">{label}</span>
    <Switch.Control>
      <Switch.Thumb />
    </Switch.Control>
  </Switch.Root>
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
