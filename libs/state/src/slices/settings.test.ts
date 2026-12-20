import { makeSettingsInitialState, settingsActions, shouldShowBackupNotice } from "./settings";
import { type AmamiStore, makeStore } from "../store";
import { accountsActions } from "./accounts";

let store: AmamiStore;
beforeEach(() => {
  store = makeStore();
});

describe("settingsSlice", () => {
  it("creates the initial state", () => {
    expect(makeSettingsInitialState(true)).toEqual({
      animationsEnabled: true,
      hiddenSections: [],
      showDollarAmounts: true,
    });
    expect(makeSettingsInitialState(false)).toEqual({
      animationsEnabled: false,
      hiddenSections: [],
      showDollarAmounts: true,
    });
  });

  it("can toggle animations", () => {
    store.dispatch(settingsActions.setAnimationsEnabled(false));

    expect(store.getState().settings.animationsEnabled).toBe(false);

    store.dispatch(settingsActions.setAnimationsEnabled(true));

    expect(store.getState().settings.animationsEnabled).toBe(true);
  });

  it("can toggle dollar amounts", () => {
    store.dispatch(settingsActions.setShowDollarAmounts(false));

    expect(store.getState().settings.showDollarAmounts).toBe(false);

    store.dispatch(settingsActions.setShowDollarAmounts(true));

    expect(store.getState().settings.showDollarAmounts).toBe(true);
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

  it("reminds the user to back up until a backup is downloaded", () => {
    const shouldShow = () => shouldShowBackupNotice(store.getState().settings);

    expect(shouldShow()).toBe(true);
    store.dispatch(settingsActions.recordBackup(100));
    expect(shouldShow()).toBe(false);

    store.dispatch(settingsActions.recordSecretSaved(200));
    expect(shouldShow()).toBe(true);
    store.dispatch(settingsActions.dismissBackupNotice(300));
    expect(shouldShow()).toBe(false);

    store.dispatch(settingsActions.recordSecretSaved(400));
    expect(shouldShow()).toBe(true);
    store.dispatch(settingsActions.recordBackup(500));
    expect(shouldShow()).toBe(false);
  });

  it("records secret-saving actions through the middleware", () => {
    expect(store.getState().settings.lastSecretSavedAt).toBeUndefined();

    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh: "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb",
        keyName: "default",
        encryptedSecretKey: { iv: "", salt: "", data: "" },
      })
    );

    expect(store.getState().settings.lastSecretSavedAt).toBeDefined();
  });
});
