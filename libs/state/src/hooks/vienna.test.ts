import { type SecretKeyAccount, mockSecretKeyAccount } from "@amami/core";
import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import { type Keyring } from "@amami/pq-crypto";
import { VIENNANET } from "@amami/tezos";

import { accountsActions, networksActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { act, addTestAccount, renderHook } from "../testUtils";
import { useImplicitAccounts } from "./useImplicitAccounts";
import {
  useGetKeyringSecretKey,
  usePendingKeyringSecret,
  useSaveAccountKeyring,
} from "./vienna";

const PASSWORD = "password123";
const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const ED_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

const makeStatefulAccount = (): SecretKeyAccount => {
  const base = {
    ...mockSecretKeyAccount(3, "Stateful"),
    pk: ED_PUBLIC,
    address: { type: "implicit" as const, pkh: ED_PKH },
  };
  return {
    ...base,
    keyring: {
      keys: [
        { name: "default", scheme: "ed25519", publicKey: base.pk },
        {
          name: "pq",
          scheme: "ml-dsa-44",
          publicKey: "mdpk1pq",
        },
        {
          name: "rescue_key",
          scheme: "slh-dsa-sha2-128s",
          publicKey: "SLpk1rescue",
        },
      ],
    },
  };
};

describe("Vienna state hooks", () => {
  it("decrypts the default secret from secretKeys and extra keys from keyringSecretKeys", async () => {
    const account = makeStatefulAccount();
    addTestAccount(store, account);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: account.address.pkh,
        encryptedSecretKey: await encrypt(ED_SECRET, PASSWORD),
      })
    );
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh: account.address.pkh,
        keyName: "pq",
        encryptedSecretKey: await encrypt("pq-secret", PASSWORD),
      })
    );
    const { result } = renderHook(() => useGetKeyringSecretKey(), { store });

    await expect(
      result.current(account, "default", PASSWORD)
    ).resolves.toBe(ED_SECRET);
    await expect(result.current(account, "pq", PASSWORD)).resolves.toBe(
      "pq-secret"
    );
    await expect(result.current(account, "missing", PASSWORD)).rejects.toThrow(
      "Unknown keyring key: missing"
    );
  });

  it("does not use the address secret when default is another key", async () => {
    const account: SecretKeyAccount = {
      ...makeStatefulAccount(),
      keyring: {
        keys: [
          { name: "default", scheme: "ml-dsa-44", publicKey: "mdpk1pq" },
          { name: "ed25519", scheme: "ed25519", publicKey: ED_PUBLIC },
        ],
      },
    };
    addTestAccount(store, account);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: account.address.pkh,
        encryptedSecretKey: await encrypt(ED_SECRET, PASSWORD),
      })
    );
    const { result } = renderHook(() => useGetKeyringSecretKey(), { store });

    await expect(result.current(account, "default", PASSWORD)).rejects.toThrow(
      'Missing secret key for keyring key "default".'
    );
    await expect(result.current(account, "ed25519", PASSWORD)).rejects.toThrow(
      'Missing secret key for keyring key "ed25519".'
    );
  });

  it("saves updated keyring metadata with encrypted added and removed secrets", async () => {
    const account = makeStatefulAccount();
    addTestAccount(store, account);
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh: account.address.pkh,
        keyName: "pq",
        encryptedSecretKey: await encrypt("old-pq-secret", PASSWORD),
      })
    );
    const updatedKeyring: Keyring = {
      keys: [
        ...account.keyring!.keys.filter(key => key.name !== "pq"),
        { name: "added", scheme: "p256", publicKey: "p2pk1added" },
      ],
    };
    const { result } = renderHook(() => useSaveAccountKeyring(), { store });

    await act(() =>
      result.current({
        pkh: account.address.pkh,
        keyring: updatedKeyring,
        password: PASSWORD,
        addedSecrets: { added: "added-secret" },
        removedKeyName: "pq",
      })
    );

    expect(
      store.getState().accounts.keyrings.mainnet?.[account.address.pkh]?.keyring
    ).toEqual(updatedKeyring);
    const secrets = store.getState().accounts.keyringSecretKeys.mainnet![
      account.address.pkh
    ]!;
    expect(secrets.pq).toBeUndefined();
    expect(await decrypt(secrets.added as any, PASSWORD)).toBe("added-secret");
  });

  it("does not remove a secret whose name is retained in the updated keyring", async () => {
    const account = makeStatefulAccount();
    addTestAccount(store, account);
    await act(async () => {
      store.dispatch(
        accountsActions.addKeyringSecretKey({
          networkName: "mainnet",
          pkh: account.address.pkh,
          keyName: "pq",
          encryptedSecretKey: await encrypt("pq-secret", PASSWORD),
        })
      );
    });
    const updatedKeyring: Keyring = {
      keys: [
        ...account.keyring!.keys.filter(key => key.name !== "pq"),
        { name: "pq", scheme: "p256", publicKey: "p2pk1improved" },
      ],
    };
    const { result } = renderHook(() => useSaveAccountKeyring(), { store });

    await act(() =>
      result.current({
        pkh: account.address.pkh,
        keyring: updatedKeyring,
        password: PASSWORD,
        addedSecrets: { pq: "new-pq-secret" },
        removedKeyName: "pq",
      })
    );

    const secrets = store.getState().accounts.keyringSecretKeys.mainnet![
      account.address.pkh
    ]!;
    expect(await decrypt(secrets.pq as EncryptedData, PASSWORD)).toBe(
      "new-pq-secret"
    );
  });

  it("exposes account keyring metadata only on the network where it is scoped", () => {
    const account = makeStatefulAccount();
    addTestAccount(store, account);
    const { result } = renderHook(() => useImplicitAccounts(), { store });

    expect(result.current[0].keyring).toEqual(account.keyring);

    act(() => {
      store.dispatch(networksActions.setCurrent(VIENNANET));
    });
    expect(result.current[0].keyring).toBeUndefined();
  });

  it("does not expose a keyring saved on another network", async () => {
    const account = makeStatefulAccount();
    addTestAccount(store, account);
    store.dispatch(networksActions.setCurrent(VIENNANET));
    const { result } = renderHook(() => useGetKeyringSecretKey(), { store });

    await expect(result.current(account, "pq", PASSWORD)).rejects.toThrow(
      "Unknown keyring key: pq"
    );
  });

  it("flushes persistence after staging and before injecting", async () => {
    const account = makeStatefulAccount();
    const order: string[] = [];
    const flush = vi.fn(async () => {
      order.push("flush");
    });
    const { result } = renderHook(() => usePendingKeyringSecret(flush), {
      store,
    });

    await act(async () => {
      await result.current.run(
        {
          pkh: account.address.pkh,
          keyName: "added",
          publicKey: "edpk1added",
          secretKey: "added-secret",
          password: PASSWORD,
        },
        async () => {
          order.push("inject");
          return "opHash";
        },
        async () => {
          order.push("wait");
        }
      );
    });

    expect(flush).toHaveBeenCalledTimes(1);
    expect(order).toEqual(["flush", "inject", "wait"]);
  });

  it("stages a mutation secret before injection, promotes after inclusion and discards failed injections", async () => {
    const account = makeStatefulAccount();
    const { result } = renderHook(() => usePendingKeyringSecret(), { store });
    const pending = () =>
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[
        account.address.pkh
      ]?.added;
    const secret = () =>
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ]?.added;
    const params = {
      pkh: account.address.pkh,
      keyName: "added",
      publicKey: "edpk1added",
      secretKey: "added-secret",
      password: PASSWORD,
    };

    await act(async () => {
      await result.current.run(
        params,
        async () => {
          expect(pending()).toBeDefined();
          expect(secret()).toBeUndefined();
          return "opHash";
        },
        async () => undefined
      );
    });
    expect(pending()).toBeUndefined();
    expect(await decrypt(secret() as EncryptedData, PASSWORD)).toBe(
      "added-secret"
    );

    await act(async () => {
      await expect(
        result.current.run(
          { ...params, keyName: "failed", publicKey: "edpk1failed" },
          async () => {
            throw new Error("inject failed");
          },
          async () => undefined
        )
      ).rejects.toThrow("inject failed");
    });
    expect(
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[
        account.address.pkh
      ]?.failed
    ).toBeUndefined();

    await act(async () => {
      await expect(
        result.current.run(
          { ...params, keyName: "ambiguous", publicKey: "edpk1ambiguous" },
          async () => "ooIncluded",
          async () => {
            throw new Error("wait failed");
          }
        )
      ).rejects.toThrow("wait failed");
    });
    expect(
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[
        account.address.pkh
      ]?.ambiguous?.publicKey
    ).toBe("edpk1ambiguous");
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ]?.ambiguous
    ).toBeUndefined();
  });

  it("stages, promotes and rolls back multiple keyring secrets together", async () => {
    const account = makeStatefulAccount();
    const { result } = renderHook(() => usePendingKeyringSecret(), { store });
    const pending = (keyName: string) =>
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[
        account.address.pkh
      ]?.[keyName];
    const stored = (keyName: string) =>
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ]?.[keyName];
    const secrets = [
      {
        pkh: account.address.pkh,
        keyName: "first",
        publicKey: "edpk1first",
        secretKey: "first-secret",
        password: PASSWORD,
      },
      {
        pkh: account.address.pkh,
        keyName: "second",
        publicKey: "edpk1second",
        secretKey: "second-secret",
        password: PASSWORD,
      },
    ];

    await act(async () => {
      await result.current.runMany(
        secrets,
        async () => {
          expect(pending("first")).toBeDefined();
          expect(pending("second")).toBeDefined();
          return "opHash";
        },
        async () => undefined
      );
    });
    expect(pending("first")).toBeUndefined();
    expect(pending("second")).toBeUndefined();
    expect(await decrypt(stored("first") as EncryptedData, PASSWORD)).toBe(
      "first-secret"
    );
    expect(await decrypt(stored("second") as EncryptedData, PASSWORD)).toBe(
      "second-secret"
    );

    await act(async () => {
      await expect(
        result.current.runMany(
          secrets.map(secret => ({
            ...secret,
            keyName: `failed-${secret.keyName}`,
          })),
          async () => {
            throw new Error("inject failed");
          },
          async () => undefined
        )
      ).rejects.toThrow("inject failed");
    });
    expect(pending("failed-first")).toBeUndefined();
    expect(pending("failed-second")).toBeUndefined();
  });
});
