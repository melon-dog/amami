import { createSlice } from "@reduxjs/toolkit";

type State = {
  animationsEnabled: boolean;
  hiddenSections: string[];
  showDollarAmounts: boolean;
};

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
  },
});

export const settingsActions = settingsSlice.actions;
