import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, accountsActions, makeStore } from "@amami/state";

import { deriveRescueKey } from "./pqKeyDerivation";
import { usePqKeyDiscovery } from "./usePqKeyDiscovery";
import { act, renderHook } from "../../mocks/testUtils";

vi.mock("./pqKeyDerivation", () => ({
  deriveRescueKey: vi.fn(
    ({ accountIndex, keyIndex }: { accountIndex: number; keyIndex: number }) => ({
      publicKey: `SLpk-${accountIndex}-${keyIndex}`,
      secretKey: "secret",
    })
  ),
  deriveKeyringKey: vi.fn(
    ({
      accountIndex,
      scheme,
      keyIndex,
    }: {
      accountIndex: number;
      scheme: string;
      keyIndex: number;
    }) => ({ publicKey: `${scheme}-${accountIndex}-${keyIndex}`, secretKey: "secret" })
  ),
}));

let store: AmamiStore;
let account: ReturnType<typeof mockMnemonicAccount>;

beforeEach(() => {
  store = makeStore();
  account = mockMnemonicAccount(0, { label: "Seed account" });
  store.dispatch(accountsActions.addAccount(account));
  store.dispatch(
    accountsActions.setAccountKeyring({
      networkName: "mainnet",
      pkh: account.address.pkh,
      keyring: {
        keys: [
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s",
            publicKey: "SLpk-0-0",
          },
        ],
      },
    })
  );
});

describe("usePqKeyDiscovery", () => {
  it("derives every candidate without early stop and caches them", async () => {
    const { result } = renderHook(() => usePqKeyDiscovery(), { store });

    let summary: Awaited<ReturnType<typeof result.current.scan>> | undefined;
    await act(async () => {
      summary = await result.current.scan({
        mnemonic: "test mnemonic",
        seedFingerPrint: account.seedFingerPrint,
      });
    });

    // Account 0 has a match, account 1 is empty: two accounts are scanned.
    expect(summary).toEqual(
      expect.objectContaining({ accounts: 2, derived: 120, matched: 1 })
    );
    expect(
      store.getState().settings.pqDerivedKeys[account.seedFingerPrint]
    ).toHaveLength(120);
  });

  it("reuses cached account indices on the next scan", async () => {
    const { result } = renderHook(() => usePqKeyDiscovery(), { store });
    const params = {
      mnemonic: "test mnemonic",
      seedFingerPrint: account.seedFingerPrint,
    };

    await act(async () => {
      await result.current.scan(params);
    });
    const callsBefore = vi.mocked(deriveRescueKey).mock.calls.length;
    let second: Awaited<ReturnType<typeof result.current.scan>> | undefined;
    await act(async () => {
      second = await result.current.scan(params);
    });

    expect(second).toEqual(
      expect.objectContaining({ accounts: 2, cachedAccounts: 2, derived: 0 })
    );
    expect(vi.mocked(deriveRescueKey).mock.calls.length).toBe(callsBefore);
  });
});
