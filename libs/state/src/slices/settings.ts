import { createSlice } from "@reduxjs/toolkit";

export type ThemeId = "classic" | "sushi" | "nori";

type State = {
  animationsEnabled: boolean;
  hiddenSections: string[];
  showDollarAmounts: boolean;
  theme: ThemeId;
  /** Timestamp of the last successful backup download. */
  lastBackupAt?: number;
  /** Timestamp of the last time important secret material was persisted. */
  lastSecretSavedAt?: number;
  /** Timestamp until which the backup notice stays dismissed. */
  backupNoticeDismissedAt?: number;
};

export type SettingsState = State;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const makeSettingsInitialState = (
  animationsEnabled = !prefersReducedMotion(),
  showDollarAmounts = true
): State => ({
  animationsEnabled,
  hiddenSections: [],
  showDollarAmounts,
  theme: "classic",
});

const initialState = makeSettingsInitialState();

export const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    reset: () => initialState,
    setAnimationsEnabled: (state, { payload }: { payload: boolean }) => {
      state.animationsEnabled = payload;
    },
    setShowDollarAmounts: (state, { payload }: { payload: boolean }) => {
      state.showDollarAmounts = payload;
    },
    setTheme: (state, { payload }: { payload: ThemeId }) => {
      state.theme = payload;
    },
    setSectionVisible: (
      state,
      { payload: { section, visible } }: { payload: { section: string; visible: boolean } }
    ) => {
      const isHidden = state.hiddenSections.includes(section);

      if (visible && isHidden) {
        state.hiddenSections = state.hiddenSections.filter(hidden => hidden !== section);
      } else if (!visible && !isHidden) {
        state.hiddenSections.push(section);
      }
    },
    recordBackup: (state, { payload }: { payload: number }) => {
      state.lastBackupAt = payload;
      state.backupNoticeDismissedAt = undefined;
    },
    recordSecretSaved: (state, { payload }: { payload: number }) => {
      state.lastSecretSavedAt = payload;
      state.backupNoticeDismissedAt = undefined;
    },
    dismissBackupNotice: (state, { payload }: { payload: number }) => {
      state.backupNoticeDismissedAt = payload;
    },
  },
});

/** Whether the user should be reminded to download a local backup. */
export const shouldShowBackupNotice = (state: SettingsState): boolean => {
  const { lastBackupAt, lastSecretSavedAt, backupNoticeDismissedAt } = state;
  const needsBackup =
    lastBackupAt === undefined ||
    (lastSecretSavedAt !== undefined && lastSecretSavedAt > lastBackupAt);
  if (!needsBackup) {
    return false;
  }
  const latestActivity = Math.max(lastBackupAt ?? 0, lastSecretSavedAt ?? 0);
  return (
    backupNoticeDismissedAt === undefined ||
    backupNoticeDismissedAt < latestActivity
  );
};

export const settingsActions = settingsSlice.actions;
