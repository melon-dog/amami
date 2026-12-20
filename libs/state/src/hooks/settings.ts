import { useAppSelector } from "./useAppSelector";

export const useAnimationsEnabled = () =>
  useAppSelector(state => state.settings.animationsEnabled);

export const useHiddenSections = () => useAppSelector(state => state.settings.hiddenSections);

export const useShowDollarAmounts = () =>
  useAppSelector(state => state.settings.showDollarAmounts);

export const useTheme = () => useAppSelector(state => state.settings.theme);
