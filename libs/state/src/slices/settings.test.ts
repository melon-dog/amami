import {
  makeSettingsInitialState,
  nextKeyringKeyIndex,
  nextRescueKeyIndex,
  nextSlip28AccountIndex,
  settingsActions,
  shouldShowBackupNotice,
} from "./settings";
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
      pqKeyIndices: {},
      pqDerivedKeys: {},
      slip28AccountIndices: {},
      theme: "classic",
    });
    expect(makeSettingsInitialState(false)).toEqual({
      animationsEnabled: false,
      hiddenSections: [],
      showDollarAmounts: true,
      pqKeyIndices: {},
      pqDerivedKeys: {},
      slip28AccountIndices: {},
      theme: "classic",
    });
  });

  it("changes the color theme", () => {
    store.dispatch(settingsActions.setTheme("sushi"));

    expect(store.getState().settings.theme).toBe("sushi");

    store.dispatch(settingsActions.setTheme("classic"));

    expect(store.getState().settings.theme).toBe("classic");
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

  it("tracks SLIP-28 account indices consecutively per seed", () => {
    const seed = "seed-1";
    expect(nextSlip28AccountIndex(store.getState().settings, seed)).toBe(0);
    store.dispatch(
      settingsActions.assignSlip28AccountIndex({ seedFingerPrint: seed, pkh: "tz1a", index: 0 })
    );
    store.dispatch(
      settingsActions.assignSlip28AccountIndex({ seedFingerPrint: seed, pkh: "tz1b", index: 1 })
    );

    expect(nextSlip28AccountIndex(store.getState().settings, seed)).toBe(2);
    expect(nextSlip28AccountIndex(store.getState().settings, "seed-2")).toBe(0);
  });

  it("never reuses a post-quantum key index", () => {
    const state = store.getState().settings;
    expect(nextRescueKeyIndex(state, "tz1a")).toBe(0);
    expect(nextKeyringKeyIndex(state, "tz1a", "ml-dsa-44")).toBe(0);

    store.dispatch(
      settingsActions.recordRescueKeyIndex({ pkh: "tz1a", index: 0 })
    );
    store.dispatch(
      settingsActions.recordKeyringKeyIndex({ pkh: "tz1a", scheme: "ml-dsa-44", index: 3 })
    );
    store.dispatch(
      settingsActions.recordKeyringKeyIndex({ pkh: "tz1a", scheme: "ml-dsa-44", index: 1 })
    );

    const updated = store.getState().settings;
    expect(nextRescueKeyIndex(updated, "tz1a")).toBe(1);
    expect(nextKeyringKeyIndex(updated, "tz1a", "ml-dsa-44")).toBe(4);
    expect(nextKeyringKeyIndex(updated, "tz1a", "slh-dsa-sha2-128s")).toBe(0);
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
