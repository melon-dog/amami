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

const SETTINGS_ROW_CLASSES = `
  flex items-center justify-between gap-3 border-bs border-gray-800 px-5 py-3.5
  text-gray-200 transition-colors
  first:border-transparent
`;

const SETTINGS_SWITCH_CLASSES = `
  justify-between border-bs border-gray-800 px-5 py-3.5 text-gray-200
  transition-colors inline-full
  first:border-transparent
  hover:bg-gray-800
`;

export const SettingsButtonRow = ({
  children,
  className,
  isSelected,
  onClick,
}: PropsWithChildren<{ className?: string; isSelected?: boolean; onClick?: () => void }>) => (
  <button
    className={cn(
      SETTINGS_ROW_CLASSES,
      `
        cursor-pointer text-start inline-full hover:bg-gray-800
      `,
      isSelected && "bg-gray-800",
      className
    )}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);

export const SettingsSwitchCard = ({
  label,
  ...props
}: Omit<ComponentProps<typeof Switch.Root>, "children"> & { label: string }) => (
  <Switch.Root className={SETTINGS_SWITCH_CLASSES} {...props}>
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
  <SettingsButtonRow className={className} isSelected={isSelected} onClick={onClick}>
    <h2 className="text-sm leading-[1.2] font-semibold">{left}</h2>
    <ChevronRightIcon className="block-4 inline-4" />
  </SettingsButtonRow>
);
