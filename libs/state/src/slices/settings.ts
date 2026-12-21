import { createSlice } from "@reduxjs/toolkit";

export type ThemeId = "classic" | "sushi" | "nori";

export type PqKeyIndexRecord = {
  rescue?: number;
  keyring?: Record<string, number | undefined>;
};

type State = {
  animationsEnabled: boolean;
  hiddenSections: string[];
  showDollarAmounts: boolean;
  /** Highest derived key index given per account, scheme and role. */
  pqKeyIndices: Record<string, PqKeyIndexRecord | undefined>;
  /** SLIP-28 account index of each mnemonic, keyed by seed and address. */
  slip28AccountIndices: Record<
    string,
    Record<string, number | undefined> | undefined
  >;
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
  pqKeyIndices: {},
  slip28AccountIndices: {},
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
    recordRescueKeyIndex: (
      state,
      { payload }: { payload: { pkh: string; index: number } }
    ) => {
      const entry = (state.pqKeyIndices[payload.pkh] ??= {});
      entry.rescue = Math.max(entry.rescue ?? -1, payload.index);
    },
    recordKeyringKeyIndex: (
      state,
      {
        payload,
      }: { payload: { pkh: string; scheme: string; index: number } }
    ) => {
      const entry = (state.pqKeyIndices[payload.pkh] ??= {});
      entry.keyring ??= {};
      entry.keyring[payload.scheme] = Math.max(
        entry.keyring[payload.scheme] ?? -1,
        payload.index
      );
    },
    assignSlip28AccountIndex: (
      state,
      {
        payload,
      }: {
        payload: { seedFingerPrint: string; pkh: string; index: number };
      }
    ) => {
      const byPkh = (state.slip28AccountIndices[payload.seedFingerPrint] ??= {});
      byPkh[payload.pkh] = payload.index;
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

/** Next rescue key index which was never given for the account. */
export const nextRescueKeyIndex = (state: SettingsState, pkh: string): number =>
  (state.pqKeyIndices[pkh]?.rescue ?? -1) + 1;

/** Next keyring key index which was never given for the account and scheme. */
export const nextKeyringKeyIndex = (
  state: SettingsState,
  pkh: string,
  scheme: string
): number => (state.pqKeyIndices[pkh]?.keyring?.[scheme] ?? -1) + 1;

/** Next SLIP-28 account index which was never assigned for the seed. */
export const nextSlip28AccountIndex = (
  state: SettingsState,
  seedFingerPrint: string
): number =>
  Math.max(
    -1,
    ...Object.values(state.slip28AccountIndices[seedFingerPrint] ?? {}).filter(
      (index): index is number => index !== undefined
    )
  ) + 1;
