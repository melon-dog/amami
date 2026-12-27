import { Fragment } from "react";
import { cn } from "@amami/components";
import { type ThemeId, settingsActions, useAppDispatch, useTheme } from "@amami/state";

import { CheckmarkIcon } from "../../../assets/icons";
import { SettingsButtonRow } from "../../../components/SettingsRows";

const THEME_GROUPS: { title: string; themes: { id: ThemeId; label: string }[] }[] = [
  {
    title: "Standard contrast",
    themes: [
      { id: "classic", label: "Classic" },
      { id: "nori", label: "Nori" },
      { id: "sushi", label: "Sushi" },
    ],
  },
  {
    title: "High contrast",
    themes: [
      { id: "wasabi", label: "Wasabi" },
      { id: "sake", label: "Sake" },
      { id: "fuji", label: "Fuji" },
      { id: "miso", label: "Miso" },
      { id: "ume", label: "Ume" },
      { id: "matcha", label: "Matcha" },
      { id: "sakura", label: "Sakura" },
      { id: "kohaku", label: "Kohaku" },
      { id: "sumi", label: "Sumi" },
    ],
  },
];

const SWATCH_CLASSES = "rounded-full block-2 inline-2";

const ThemeSwatches = ({ theme }: { theme: ThemeId }) => (
  <span
    aria-hidden="true"
    className="
      flex items-center gap-1 rounded-full bg-canvas/50 p-1 ring-1 ring-border
    "
    data-theme={theme}
  >
    <span className={cn(SWATCH_CLASSES, "bg-card ring-1 ring-border-strong")} />
    <span className={cn(SWATCH_CLASSES, "bg-surface-raised")} />
    <span className={cn(SWATCH_CLASSES, "bg-primary")} />
    <span className={cn(SWATCH_CLASSES, "bg-danger")} />
  </span>
);

export const ThemeCard = () => {
  const theme = useTheme();
  const dispatch = useAppDispatch();

  return (
    <>
      {THEME_GROUPS.map(({ title, themes }) => (
        <Fragment key={title}>
          <h4 className="
            m-0 border-bs border-border px-5 pbs-3 pbe-1.5 text-xs
            tracking-wider text-text-subtle uppercase
          ">
            {title}
          </h4>
          {themes.map(({ id, label }) => (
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
        </Fragment>
      ))}
    </>
  );
};
