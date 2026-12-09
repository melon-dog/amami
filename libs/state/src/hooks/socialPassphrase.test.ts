import { mockMnemonicAccount } from "@amami/core";
import { decrypt, encrypt } from "@amami/crypto";
import { deriveSocialMnemonic } from "@amami/social-auth";
import { mnemonic1 } from "@amami/test-utils";
import { defaultDerivationPathTemplate, generateHash, isAccountRevealed } from "@amami/tezos";

import {
  useIsSocialPassphraseSet,
  useReconstructSocialAccounts,
  useRestoreSocialAccount,
  useRevealSocialPassphrase,
  useSaveSocialPassphrase,
  useSocialAccountExists,
  useSocialAccounts,
} from "./socialPassphrase";
import { type AmamiStore, makeStore } from "../store";
import { act, addTestAccount, renderHook } from "../testUtils";

vi.mock("@amami/crypto", () => ({
  encrypt: vi.fn(async (value: string, password: string) => `enc:${password}:${value}`),
  decrypt: vi.fn(async (data: string, password: string) => {
    const prefix = `enc:${password}:`;
    if (!data.startsWith(prefix)) {
      throw new Error("Invalid password");
    }
    return data.slice(prefix.length);
  }),
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  generateHash: vi.fn(),
  isAccountRevealed: vi.fn(),
}));

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  vi.mocked(isAccountRevealed).mockResolvedValue(false);
  vi.mocked(generateHash).mockReturnValue("mock-fingerprint");
  vi.mocked(encrypt).mockClear();
  vi.mocked(decrypt).mockClear();
});

const socialAccount = () => ({
  ...mockMnemonicAccount(0, { label: "Google" }),
  socialProvider: "google" as const,
  socialId: "google-user-id",
});

describe("social passphrase hooks", () => {
  it("stores the passphrase encrypted with the master password", async () => {
    const { result } = renderHook(() => useSaveSocialPassphrase(), { store });

    await act(() => result.current("my social passphrase", "master-password"));

    expect(store.getState().accounts.socialPassphrase).toBe(
      "enc:master-password:my social passphrase"
    );
  });

  it("reveals the passphrase only with the master password", async () => {
    const { result: save } = renderHook(() => useSaveSocialPassphrase(), { store });
    await act(() => save.current("my social passphrase", "master-password"));

    const { result: reveal } = renderHook(() => useRevealSocialPassphrase(), { store });

    await expect(reveal.current("master-password")).resolves.toBe("my social passphrase");
    await expect(reveal.current("wrong-password")).rejects.toThrow("Invalid password");
  });

  it("reports whether the passphrase is configured", () => {
    const { result } = renderHook(() => useIsSocialPassphraseSet(), { store });
    expect(result.current).toBe(false);

    act(() => {
      store.dispatch({
        type: "accounts/setSocialPassphrase",
        payload: { encrypted: "enc:master-password:passphrase" },
      });
    });

    expect(result.current).toBe(true);
  });

  it("detects an already linked social identity", () => {
    const account = socialAccount();
    addTestAccount(store, account);

    const { result } = renderHook(() => useSocialAccountExists(), { store });

    expect(result.current("google", account.socialId)).toBe(true);
    expect(result.current("google", "another-id")).toBe(false);
    expect(result.current("twitter", account.socialId)).toBe(false);
  });

  it("creates a mnemonic account with the social identity and stores its seed", async () => {
    const { result } = renderHook(() => useRestoreSocialAccount(), { store });

    await act(() =>
      result.current({
        mnemonic: mnemonic1,
        password: "master-password",
        label: "Google",
        provider: "google",
        socialId: "google-user-id",
        passphrase: "my social passphrase",
      })
    );

    const { items, seedPhrases, socialPassphrase } = store.getState().accounts;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: "mnemonic",
      label: "Google",
      socialProvider: "google",
      socialId: "google-user-id",
    });
    expect(seedPhrases["mock-fingerprint"]).toBe(`enc:master-password:${mnemonic1}`);
    expect(socialPassphrase).toBe("enc:master-password:my social passphrase");
  });

  it("rebuilds social accounts and updates the stored passphrase", async () => {
    const old = socialAccount();
    addTestAccount(store, old);
    store.dispatch({
      type: "accounts/setSocialPassphrase",
      payload: { encrypted: "enc:old-password:old passphrase" },
    });

    const { result } = renderHook(() => useReconstructSocialAccounts(), { store });
    let rebuilt: Awaited<ReturnType<typeof result.current>> = [];
    await act(async () => {
      rebuilt = await result.current({
        newPassphrase: "new social passphrase",
        masterPassword: "master-password",
      });
    });

    const expectedMnemonic = await deriveSocialMnemonic({
      provider: "google",
      userId: old.socialId,
      passphrase: "new social passphrase",
    });
    const { items, seedPhrases, socialPassphrase } = store.getState().accounts;

    expect(items).toHaveLength(rebuilt.length);
    expect(items.some(account => account.address.pkh === old.address.pkh)).toBe(false);
    expect(items[0]).toMatchObject({
      socialProvider: "google",
      socialId: old.socialId,
      derivationPathTemplate: defaultDerivationPathTemplate,
    });
    expect(seedPhrases["mock-fingerprint"]).toBe(`enc:master-password:${expectedMnemonic}`);
    expect(socialPassphrase).toBe("enc:master-password:new social passphrase");
  });

  it("keeps the old accounts and passphrase when rebuilding fails", async () => {
    const old = socialAccount();
    addTestAccount(store, old);
    store.dispatch({
      type: "accounts/setSocialPassphrase",
      payload: { encrypted: "enc:old-password:old passphrase" },
    });
    vi.mocked(isAccountRevealed).mockRejectedValueOnce(new Error("rpc failed"));

    const { result } = renderHook(() => useReconstructSocialAccounts(), { store });

    await expect(
      act(() =>
        result.current({
          newPassphrase: "new social passphrase",
          masterPassword: "master-password",
        })
      )
    ).rejects.toThrow("rpc failed");

    const { items, socialPassphrase } = store.getState().accounts;
    expect(items).toEqual([old]);
    expect(socialPassphrase).toBe("enc:old-password:old passphrase");
  });

  it("lists only social mnemonic accounts", () => {
    addTestAccount(store, socialAccount());
    addTestAccount(store, mockMnemonicAccount(1, { label: "Plain" }));

    const { result } = renderHook(() => useSocialAccounts(), { store });

    expect(result.current.map(account => account.label)).toEqual(["Google"]);
  });
});
