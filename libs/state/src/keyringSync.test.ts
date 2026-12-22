import { mockImplicitAccount, mockMnemonicAccount } from "@amami/core";
import { deriveRescueKey, encodePublicKey } from "@amami/pq-crypto";
import { VIENNANET, bytesToHex, keyringAuthenticatorHash } from "@amami/tezos";

const rpcMocks = vi.hoisted(() => ({
  getRpcKeyringState: vi.fn(),
  getRpcChainId: vi.fn(),
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getRpcKeyringState: rpcMocks.getRpcKeyringState,
  getRpcChainId: rpcMocks.getRpcChainId,
}));

import {
  PENDING_KEYRING_SECRET_TTL_MS,
  resetKeyringSyncCache,
  syncAccountKeyring,
} from "./keyringSync";
import { accountsActions } from "./slices";
import { makeStore } from "./store";
import { addTestAccount } from "./testUtils";

const ED_PUBLIC =
  "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const rescue = deriveRescueKey({ seed: new Uint8Array(32).fill(0x51) });
const SLH_PUBLIC = encodePublicKey("slh-dsa-sha2-128s", rescue.publicKey);
const keys = [
  { name: "default", publicKey: ED_PUBLIC },
  { name: "rescue_key", publicKey: SLH_PUBLIC },
];
const authenticatorHash = bytesToHex(
  keyringAuthenticatorHash(keys)
);

const setupStore = () => {
  const store = makeStore();
  const account = mockImplicitAccount(0);
  addTestAccount(store, account);
  return { store, account };
};

beforeEach(() => {
  vi.clearAllMocks();
  resetKeyringSyncCache();
  rpcMocks.getRpcChainId.mockResolvedValue("NetX");
});

const statefulRpc = () => ({
  keys,
  authenticatorHash,
  rescueKey: SLH_PUBLIC,
  managerKey: ED_PUBLIC,
});

describe("syncAccountKeyring", () => {
  it("fetches the chain keyring, derives schemes and caches verification metadata", async () => {
    const { store, account } = setupStore();
    rpcMocks.getRpcKeyringState.mockResolvedValue(statefulRpc());

    const result = await syncAccountKeyring(
      { dispatch: store.dispatch as any, getState: store.getState },
      account,
      VIENNANET
    );

    expect(result.status).toBe("synced");
    if (result.status !== "synced") {
      return;
    }
    expect(result.account.keyring?.keys).toEqual([
      { name: "default", publicKey: ED_PUBLIC, scheme: "ed25519" },
      {
        name: "rescue_key",
        publicKey: SLH_PUBLIC,
        scheme: "slh-dsa-sha2-128s",
      },
    ]);
    const cached =
      store.getState().accounts.keyrings[VIENNANET.name]?.[account.address.pkh];
    expect(cached).toEqual({
      keyring: result.keyring,
      authenticatorHash,
      syncedAt: expect.any(Number),
      chainId: "NetX",
    });
  });

  it("never prunes the key material of a pending tza account", async () => {
    const store = makeStore();
    const account = {
      ...mockMnemonicAccount(3),
      address: {
        type: "implicit" as const,
        pkh: "tzaaDNZGhmLtn6L9vjPTWyLzQGTyLWrzxNik",
      },
      pendingInit: { salt: "aabb" },
    };
    const pkh = account.address.pkh;
    store.dispatch(accountsActions.addAccount(account));
    const keyring = {
      keys: [
        { name: "default", scheme: "ml-dsa-44" as const, publicKey: "mdpk1" },
      ],
    };
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: VIENNANET.name,
        pkh,
        keyring,
      })
    );
    const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: VIENNANET.name,
        pkh,
        keyName: "default",
        encryptedSecretKey,
      })
    );
    rpcMocks.getRpcKeyringState.mockResolvedValue({
      keys: null,
      authenticatorHash: null,
      rescueKey: null,
      managerKey: null,
    });

    const result = await syncAccountKeyring(
      { dispatch: store.dispatch as any, getState: store.getState },
      account,
      VIENNANET
    );

    expect(result.status).toBe("pending");
    expect(
      store.getState().accounts.keyrings[VIENNANET.name]?.[pkh]?.keyring
    ).toEqual(keyring);
    expect(
      store.getState().accounts.keyringSecretKeys[VIENNANET.name]?.[pkh]
    ).toEqual({ default: encryptedSecretKey });
  });

  it("promotes a staged secret once its public key appears on-chain", async () => {
    const { store, account } = setupStore();
    rpcMocks.getRpcKeyringState.mockResolvedValue(statefulRpc());
    const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };
    store.dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyName: "rescue_key",
        publicKey: SLH_PUBLIC,
        encryptedSecretKey,
      })
    );

    await syncAccountKeyring(
      { dispatch: store.dispatch as any, getState: store.getState },
      account,
      VIENNANET
    );

    expect(
      store.getState().accounts.keyringSecretKeys[VIENNANET.name]?.[
        account.address.pkh
      ]?.rescue_key
    ).toEqual(encryptedSecretKey);
    expect(
      store.getState().accounts.pendingKeyringSecrets[VIENNANET.name]?.[
        account.address.pkh
      ]?.rescue_key
    ).toBeUndefined();
  });

  it("discards stale pending secrets but keeps recent pending operations", async () => {
    const { store, account } = setupStore();
    rpcMocks.getRpcKeyringState.mockResolvedValue(statefulRpc());
    const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };
    store.dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyName: "stale",
        publicKey: "edpk1stale",
        encryptedSecretKey,
        stagedAt: Date.now() - PENDING_KEYRING_SECRET_TTL_MS - 1,
      })
    );
    store.dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyName: "inflight",
        publicKey: "edpk1inflight",
        encryptedSecretKey,
        stagedAt: Date.now(),
      })
    );

    await syncAccountKeyring(
      { dispatch: store.dispatch as any, getState: store.getState },
      account,
      VIENNANET
    );

    const pending =
      store.getState().accounts.pendingKeyringSecrets[VIENNANET.name]?.[
        account.address.pkh
      ];
    expect(pending?.stale).toBeUndefined();
    expect(pending?.inflight).toEqual({
      publicKey: "edpk1inflight",
      encryptedSecretKey,
      stagedAt: expect.any(Number),
    });
  });

  it("clears pending secrets when the chain reports a non-stateful account", async () => {
    const { store, account } = setupStore();
    rpcMocks.getRpcKeyringState.mockResolvedValue({
      keys: null,
      authenticatorHash: null,
      rescueKey: null,
      managerKey: null,
    });
    store.dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyName: "added",
        publicKey: "edpk1added",
        encryptedSecretKey: { iv: "00", salt: "00", data: "00" },
        stagedAt: Date.now(),
      })
    );
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyName: "added",
        encryptedSecretKey: { iv: "00", salt: "00", data: "00" },
      })
    );

    await syncAccountKeyring(
      { dispatch: store.dispatch as any, getState: store.getState },
      account,
      VIENNANET
    );

    expect(
      store.getState().accounts.pendingKeyringSecrets[VIENNANET.name]?.[
        account.address.pkh
      ]?.added
    ).toBeUndefined();
    expect(
      store.getState().accounts.keyringSecretKeys[VIENNANET.name]?.[
        account.address.pkh
      ]?.added
    ).toBeUndefined();
  });

  it("removes stale cached keyring secrets that are absent on-chain", async () => {
    const { store, account } = setupStore();
    rpcMocks.getRpcKeyringState.mockResolvedValue(statefulRpc());
    const rescueSecret = { iv: "01", salt: "02", data: "03" };
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyName: "rescue_key",
        encryptedSecretKey: rescueSecret,
      })
    );
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyName: "ed25519",
        encryptedSecretKey: { iv: "04", salt: "05", data: "06" },
      })
    );

    await syncAccountKeyring(
      { dispatch: store.dispatch as any, getState: store.getState },
      account,
      VIENNANET
    );

    const secrets =
      store.getState().accounts.keyringSecretKeys[VIENNANET.name]?.[
        account.address.pkh
      ];
    expect(secrets?.rescue_key).toEqual(rescueSecret);
    expect(secrets?.ed25519).toBeUndefined();
  });

  it("treats a null RPC response as non-stateful and clears only that network cache", async () => {
    const { store, account } = setupStore();
    const keyring = {
      keys: [
        { name: "default", scheme: "ed25519" as const, publicKey: ED_PUBLIC },
        { name: "rescue_key", scheme: "slh-dsa-sha2-128s" as const, publicKey: SLH_PUBLIC },
      ],
    };
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyring,
      })
    );
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: "mainnet",
        pkh: account.address.pkh,
        keyring,
      })
    );
    rpcMocks.getRpcKeyringState.mockResolvedValue({
      keys: null,
      authenticatorHash: null,
      rescueKey: null,
      managerKey: null,
    });

    const result = await syncAccountKeyring(
      { dispatch: store.dispatch as any, getState: store.getState },
      account,
      VIENNANET
    );

    expect(result.status).toBe("legacy");
    expect(result.account.keyring).toBeUndefined();
    expect(
      store.getState().accounts.keyrings[VIENNANET.name]?.[account.address.pkh]
    ).toBeUndefined();
    expect(
      store.getState().accounts.keyrings.mainnet?.[account.address.pkh]?.keyring
    ).toEqual(keyring);
  });

  it("deduplicates concurrent sync requests and clears in-flight tracking", async () => {
    const { store, account } = setupStore();
    let resolve!: (value: ReturnType<typeof statefulRpc>) => void;
    const response = new Promise<ReturnType<typeof statefulRpc>>(res => {
      resolve = res;
    });
    rpcMocks.getRpcKeyringState.mockReturnValue(response);
    const context = {
      dispatch: store.dispatch as any,
      getState: store.getState,
    };

    const first = syncAccountKeyring(context, account, VIENNANET);
    const second = syncAccountKeyring(context, account, VIENNANET);
    expect(second).toBe(first);
    expect(rpcMocks.getRpcKeyringState).toHaveBeenCalledTimes(1);

    resolve(statefulRpc());
    await expect(first).resolves.toMatchObject({ status: "synced" });

    rpcMocks.getRpcKeyringState.mockResolvedValue(statefulRpc());
    await syncAccountKeyring(context, account, VIENNANET);
    expect(rpcMocks.getRpcKeyringState).toHaveBeenCalledTimes(2);
  });

  it("blocks known stateful accounts when the RPC fails", async () => {
    const { store, account } = setupStore();
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: VIENNANET.name,
        pkh: account.address.pkh,
        keyring: {
          keys: [
            { name: "default", scheme: "ed25519", publicKey: ED_PUBLIC },
            { name: "rescue_key", scheme: "slh-dsa-sha2-128s", publicKey: SLH_PUBLIC },
          ],
        },
      })
    );
    rpcMocks.getRpcKeyringState.mockRejectedValue(new Error("RPC unavailable"));

    await expect(
      syncAccountKeyring(
        { dispatch: store.dispatch as any, getState: store.getState },
        account,
        VIENNANET
      )
    ).rejects.toThrow("Unable to verify the on-chain keyring: RPC unavailable");
    expect(
      store.getState().accounts.keyrings[VIENNANET.name]?.[account.address.pkh]
    ).toBeDefined();
  });

  it("allows a legacy account with no known keyring when the RPC fails", async () => {
    const { store, account } = setupStore();
    rpcMocks.getRpcKeyringState.mockRejectedValue(new Error("offline"));

    const result = await syncAccountKeyring(
      { dispatch: store.dispatch as any, getState: store.getState },
      account,
      VIENNANET
    );

    expect(result).toEqual({ status: "unavailable", account });
  });

  it("rejects a keyring response whose hash does not match", async () => {
    const { store, account } = setupStore();
    rpcMocks.getRpcKeyringState.mockResolvedValue({
      ...statefulRpc(),
      authenticatorHash: "0".repeat(64),
    });

    await expect(
      syncAccountKeyring(
        { dispatch: store.dispatch as any, getState: store.getState },
        account,
        VIENNANET
      )
    ).rejects.toThrow("does not match its authenticator hash");
    expect(
      store.getState().accounts.keyrings[VIENNANET.name]?.[account.address.pkh]
    ).toBeUndefined();
  });

  it("rejects mismatched rescue and manager keys", async () => {
    const { store, account } = setupStore();
    rpcMocks.getRpcKeyringState.mockResolvedValue({
      ...statefulRpc(),
      rescueKey: ED_PUBLIC,
    });
    await expect(
      syncAccountKeyring(
        { dispatch: store.dispatch as any, getState: store.getState },
        account,
        VIENNANET
      )
    ).rejects.toThrow("rescue key does not match");

    rpcMocks.getRpcKeyringState.mockResolvedValue({
      ...statefulRpc(),
      managerKey: SLH_PUBLIC,
    });
    await expect(
      syncAccountKeyring(
        { dispatch: store.dispatch as any, getState: store.getState },
        account,
        VIENNANET
      )
    ).rejects.toThrow("manager key does not match");
  });
});
