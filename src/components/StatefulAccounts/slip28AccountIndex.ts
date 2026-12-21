import {
  type AppDispatch,
  type SettingsState,
  nextSlip28AccountIndex,
  settingsActions,
} from "@amami/state";

/**
 * SLIP-28 account index of an address, assigned consecutively per seed the
 * first time it is needed.
 */
export const accountIndexFor = (
  settings: SettingsState,
  dispatch: AppDispatch,
  seedFingerPrint: string,
  pkh: string
): number => {
  const stored = settings.slip28AccountIndices[seedFingerPrint]?.[pkh];
  if (stored !== undefined) {
    return stored;
  }
  const index = nextSlip28AccountIndex(settings, seedFingerPrint);
  dispatch(
    settingsActions.assignSlip28AccountIndex({
      seedFingerPrint,
      pkh,
      index,
    })
  );
  return index;
};
