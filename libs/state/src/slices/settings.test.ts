import { makeSettingsInitialState, settingsActions } from "./settings";
import { type AmamiStore, makeStore } from "../store";

let store: AmamiStore;
beforeEach(() => {
  store = makeStore();
});

describe("settingsSlice", () => {
  it("creates the initial state", () => {
    expect(makeSettingsInitialState(true)).toEqual({
      animationsEnabled: true,
      hiddenSections: [],
    });
    expect(makeSettingsInitialState(false)).toEqual({
      animationsEnabled: false,
      hiddenSections: [],
    });
  });

  it("can toggle animations", () => {
    store.dispatch(settingsActions.setAnimationsEnabled(false));

    expect(store.getState().settings.animationsEnabled).toBe(false);

    store.dispatch(settingsActions.setAnimationsEnabled(true));

    expect(store.getState().settings.animationsEnabled).toBe(true);
  });

  it("hides and shows sections idempotently", () => {
    store.dispatch(settingsActions.setSectionVisible({ section: "/nfts", visible: false }));
    store.dispatch(settingsActions.setSectionVisible({ section: "/nfts", visible: false }));

    expect(store.getState().settings.hiddenSections).toEqual(["/nfts"]);

    store.dispatch(settingsActions.setSectionVisible({ section: "/nfts", visible: true }));
    store.dispatch(settingsActions.setSectionVisible({ section: "/nfts", visible: true }));

    expect(store.getState().settings.hiddenSections).toEqual([]);
  });

  it("resets to the initial state", () => {
    store.dispatch(settingsActions.setAnimationsEnabled(false));
    store.dispatch(settingsActions.setSectionVisible({ section: "/help", visible: false }));

    store.dispatch(settingsActions.reset());

    expect(store.getState().settings).toEqual(makeSettingsInitialState());
  });
});
