import { mockMnemonicAccount } from "@amami/core";
import { VIENNANET } from "@amami/tezos";

import { useAllAccounts } from "./getAccountData";
import { usePendingTzaAccounts } from "./pendingTza";
import { useVisibleImplicitAccounts } from "./visibleAccounts";
import { accountsActions, networksActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { renderHook } from "../testUtils";

const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };
const keyring = {
  keys: [
    { name: "default", scheme: "ed25519" as const, publicKey: "edpk1" },
    { name: "pq", scheme: "ml-dsa-44" as const, publicKey: "mdpk1" },
  ],
};

let store: AmamiStore;
const account = mockMnemonicAccount(0);
const pkh = account.address.pkh;

beforeEach(() => {
  store = makeStore();
  store.dispatch(
    accountsActions.upsertAccount({
      ...account,
      pendingInit: { networkName: "mainnet", salt: "aabb" },
    })
  );
  store.dispatch(
    accountsActions.setAccountKeyring({ networkName: "mainnet", pkh, keyring })
  );
  store.dispatch(accountsActions.addSecretKey({ pkh, encryptedSecretKey }));
  store.dispatch(
    accountsActions.addKeyringSecretKey({
      networkName: "mainnet",
      pkh,
      keyName: "pq",
      encryptedSecretKey,
    })
  );
});

describe("pending tza accounts", () => {
  it("resolves the pending account with its key material", () => {
    const { result } = renderHook(() => usePendingTzaAccounts(), { store });

    expect(result.current).toHaveLength(1);
    expect(result.current[0].account.pendingInit).toEqual({
      networkName: "mainnet",
      salt: "aabb",
    });
    expect(result.current[0].prepared?.account.keyringSalt).toBe("aabb");
    expect(result.current[0].prepared?.encryptedKeyringSecretKeys).toEqual({
      pq: encryptedSecretKey,
    });
  });

  it("is excluded from the visible accounts but kept in all accounts", () => {
    const visible = renderHook(() => useVisibleImplicitAccounts(), { store });
    expect(visible.result.current).toEqual([]);

    const all = renderHook(() => useAllAccounts(), { store });
    expect(all.result.current.map(item => item.address.pkh)).toEqual([pkh]);
  });

  it("only resolves on the network of the pending account", () => {
    store.dispatch(networksActions.setCurrent(VIENNANET));

    const { result } = renderHook(() => usePendingTzaAccounts(), { store });

    expect(result.current).toEqual([]);
  });
});
