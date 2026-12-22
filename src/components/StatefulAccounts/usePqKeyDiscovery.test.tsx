import { mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  makeStore,
  settingsActions,
} from "@amami/state";

import { type PqScanProgress, usePqKeyDiscovery } from "./usePqKeyDiscovery";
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

const staleKey = {
  role: "rescue" as const,
  scheme: "slh-dsa-sha2-128s" as const,
  accountIndex: 9,
  keyIndex: 9,
  publicKey: "SLpk-9-9",
};

const cacheStaleKey = () =>
  store.dispatch(
    settingsActions.recordDerivedPqKeys({
      seedFingerPrint: account.seedFingerPrint,
      keys: [staleKey],
    })
  );

const cachedPublicKeys = () =>
  store
    .getState()
    .settings.pqDerivedKeys[account.seedFingerPrint]
    ?.map(key => key.publicKey) ?? [];

describe("usePqKeyDiscovery", () => {
  it("derives every candidate without early stop and caches only the matches", async () => {
    const { result } = renderHook(() => usePqKeyDiscovery(), { store });

    let summary: Awaited<ReturnType<typeof result.current.scan>> | undefined;
    await act(async () => {
      summary = await result.current.scan({
        mnemonic: "test mnemonic",
        seedFingerPrint: account.seedFingerPrint,
      });
    });

    expect(summary).toEqual(
      expect.objectContaining({ accounts: 1, derived: 60, matched: 1 })
    );
    expect(
      store.getState().settings.pqDerivedKeys[account.seedFingerPrint]
    ).toHaveLength(1);
  });

  it("scans hidden accounts too", async () => {
    const hidden = mockMnemonicAccount(1, { label: "Hidden account" });
    store.dispatch(accountsActions.addAccount(hidden));
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: hidden.address.pkh, hidden: true })
    );
    const { result } = renderHook(() => usePqKeyDiscovery(), { store });

    let summary: Awaited<ReturnType<typeof result.current.scan>> | undefined;
    await act(async () => {
      summary = await result.current.scan({
        mnemonic: "test mnemonic",
        seedFingerPrint: account.seedFingerPrint,
      });
    });

    expect(summary).toEqual(
      expect.objectContaining({ accounts: 2, derived: 120 })
    );
    expect(
      store.getState().settings.pqDerivedKeys[account.seedFingerPrint]
    ).toHaveLength(1);
  });

  it("keeps cached keys when the scan is cancelled", async () => {
    cacheStaleKey();
    const { result } = renderHook(() => usePqKeyDiscovery(), { store });

    let scanned: Promise<unknown> | undefined;
    act(() => {
      scanned = result.current.scan({
        mnemonic: "test mnemonic",
        seedFingerPrint: account.seedFingerPrint,
      });
    });
    act(() => result.current.cancel());
    await act(async () => {
      await scanned;
    });

    expect(cachedPublicKeys()).toContain(staleKey.publicKey);
  });

  it("prunes cached keys which no longer belong to a keyring after a complete scan", async () => {
    cacheStaleKey();
    const { result } = renderHook(() => usePqKeyDiscovery(), { store });

    await act(async () => {
      await result.current.scan({
        mnemonic: "test mnemonic",
        seedFingerPrint: account.seedFingerPrint,
      });
    });

    expect(cachedPublicKeys()).toEqual(["SLpk-0-0"]);
  });

  it("keeps one overall progress across accounts, offset included", async () => {
    const second = mockMnemonicAccount(1, { label: "Second account" });
    store.dispatch(accountsActions.addAccount(second));
    const { result } = renderHook(() => usePqKeyDiscovery(), { store });
    const params = {
      mnemonic: "test mnemonic",
      seedFingerPrint: account.seedFingerPrint,
      progressBase: { keyIndex: 60, derived: 0, matched: 0 },
      progressTotalKeys: 180,
    };

    // The first pass derives every key of both accounts.
    await act(async () => {
      await result.current.scan(params);
    });

    vi.useFakeTimers();
    try {
      let scanned: Promise<unknown> | undefined;
      act(() => result.current.clearProgress());
      act(() => {
        scanned = result.current.scan(params);
      });
      const samples: PqScanProgress[] = [];
      for (
        let tick = 0;
        tick < 500 && (result.current.progress?.accountIndex ?? 0) === 0;
        tick++
      ) {
        await act(() => vi.advanceTimersByTimeAsync(1));
        if (result.current.progress) {
          samples.push(result.current.progress);
        }
      }

      expect(samples.at(-2)).toEqual(
        expect.objectContaining({
          accountIndex: 0,
          keyIndex: 60,
          overallKeyIndex: 120,
          overallKeys: 180,
          derived: 60,
        })
      );
      expect(result.current.progress).toEqual(
        expect.objectContaining({
          accountIndex: 1,
          keyIndex: 1,
          overallKeyIndex: 121,
          overallKeys: 180,
          derived: 61,
        })
      );
      const overall = samples.map(sample => sample.overallKeyIndex ?? 0);
      expect(overall).toEqual([...overall].sort((a, b) => a - b));

      await act(() => vi.runAllTimersAsync());
      await act(async () => {
        await scanned;
      });
      expect(result.current.progress).toEqual(
        expect.objectContaining({ overallKeyIndex: 180, derived: 120 })
      );
      act(() => result.current.clearProgress());
      expect(result.current.progress).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});
