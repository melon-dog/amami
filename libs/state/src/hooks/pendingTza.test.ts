import { mockMnemonicAccount } from "@amami/core";
import { VIENNANET } from "@amami/tezos";

import { useAllAccounts } from "./getAccountData";
import { usePendingTzaAccounts } from "./pendingTza";
import { useVisibleImplicitAccounts } from "./visibleAccounts";
import { accountsActions, networksActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { renderHook } from "../testUtils";

const pkh = "tzaaDNZGhmLtn6L9vjPTWyLzQGTyLWrzxNik";
const account = {
  ...mockMnemonicAccount(0),
  address: { type: "implicit" as const, pkh },
  pendingInit: { salt: "aabb" },
};
const keyring = {
  keys: [
    { name: "default", scheme: "ml-dsa-44" as const, publicKey: "mdpk1" },
    { name: "rescue_key", scheme: "slh-dsa-sha2-128s" as const, publicKey: "SLpk1" },
  ],
};
const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  store.dispatch(accountsActions.upsertAccount(account));
  store.dispatch(
    accountsActions.setAccountKeyring({ networkName: "mainnet", pkh, keyring })
  );
  store.dispatch(accountsActions.addSecretKey({ pkh, encryptedSecretKey }));
  store.dispatch(
    accountsActions.addKeyringSecretKey({
      networkName: "mainnet",
      pkh,
      keyName: "default",
      encryptedSecretKey,
    })
  );
});

describe("pending tza accounts", () => {
  it("resolves the pending account with its key material", () => {
    const { result } = renderHook(() => usePendingTzaAccounts(), { store });

    expect(result.current).toHaveLength(1);
    expect(result.current[0].account.pendingInit).toEqual({ salt: "aabb" });
    expect(result.current[0].prepared?.account.keyringSalt).toBe("aabb");
    expect(result.current[0].prepared?.encryptedKeyringSecretKeys).toEqual({
      default: encryptedSecretKey,
    });
  });

  it("is excluded from the visible accounts but kept in all accounts", () => {
    const visible = renderHook(() => useVisibleImplicitAccounts(), { store });
    expect(visible.result.current).toEqual([]);

    const all = renderHook(() => useAllAccounts(), { store });
    expect(all.result.current.map(item => item.address.pkh)).toEqual([pkh]);
  });

  it("evaluates initialization per network", () => {
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: VIENNANET.name,
        pkh,
        keyring,
        authenticatorHash: "a".repeat(64),
        syncedAt: 1,
        chainId: "NetX",
      })
    );
    store.dispatch(networksActions.setCurrent(VIENNANET));

    const pending = renderHook(() => usePendingTzaAccounts(), { store });
    expect(pending.result.current).toEqual([]);

    const visible = renderHook(() => useVisibleImplicitAccounts(), { store });
    expect(visible.result.current.map(item => item.address.pkh)).toEqual([pkh]);
  });
});
