import { cn } from "@amami/components";
import { type ThemeId, settingsActions, useAppDispatch, useTheme } from "@amami/state";

import { CheckmarkIcon } from "../../../assets/icons";
import { SettingsButtonRow } from "../../../components/SettingsRows";

const THEMES: { id: ThemeId; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "nori", label: "Nori" },
  { id: "sushi", label: "Sushi" },
  { id: "wasabi", label: "Wasabi" },
  { id: "sake", label: "Sake" },
  { id: "fuji", label: "Fuji" },
  { id: "miso", label: "Miso" },
  { id: "ume", label: "Ume" },
  { id: "matcha", label: "Matcha" },
];

const SWATCH_CLASSES = "rounded-full block-3 inline-3";

const ThemeSwatches = ({ theme }: { theme: ThemeId }) => (
  <span className="flex items-center gap-1" data-theme={theme}>
    <span className={cn(SWATCH_CLASSES, "bg-surface ring-1 ring-border-strong")} />
    <span className={cn(SWATCH_CLASSES, "bg-surface-raised")} />
    <span className={cn(SWATCH_CLASSES, "bg-primary")} />
  </span>
);

export const ThemeCard = () => {
  const theme = useTheme();
  const dispatch = useAppDispatch();

  return (
    <>
      {THEMES.map(({ id, label }) => (
        <SettingsButtonRow
          key={id}
          isSelected={theme === id}
          onClick={() => dispatch(settingsActions.setTheme(id))}
        >
          <span className="flex items-center gap-3">
            <ThemeSwatches theme={id} />
            <span className="text-sm/tight font-semibold">{label}</span>
          </span>
          {theme === id && <CheckmarkIcon className="block-4 inline-4" />}
        </SettingsButtonRow>
      ))}
    </>
  );
};
