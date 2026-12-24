import { type ComponentProps, type PropsWithChildren } from "react";
import { Switch, cn } from "@amami/components";

import { ChevronRightIcon } from "../assets/icons";

const SETTINGS_ROW_CLASSES = `
  flex items-center justify-between gap-3 border-bs border-border px-5 py-3.5
  text-text transition-colors
  first:border-transparent
`;

const SETTINGS_SWITCH_CLASSES = `
  justify-between border-bs border-border px-5 py-3.5 text-text
  transition-colors inline-full
  first:border-transparent
  hover:bg-surface-raised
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
        cursor-pointer text-start inline-full
        hover:bg-surface-raised
      `,
      isSelected && "bg-surface-raised",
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
