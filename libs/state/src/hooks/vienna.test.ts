import { type SecretKeyAccount, mockSecretKeyAccount } from "@amami/core";
import { decrypt, encrypt } from "@amami/crypto";
import { type Keyring } from "@amami/pq-crypto";
import { VNET } from "@amami/tezos";

import { accountsActions, networksActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { act, addTestAccount, renderHook } from "../testUtils";
import { useImplicitAccounts } from "./useImplicitAccounts";
import {
  useAddKeyringSecret,
  useGetKeyringSecretKey,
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

  it("exposes account keyring metadata only on the network where it is scoped", () => {
    const account = makeStatefulAccount();
    addTestAccount(store, account);
    const { result } = renderHook(() => useImplicitAccounts(), { store });

    expect(result.current[0].keyring).toEqual(account.keyring);

    act(() => {
      store.dispatch(networksActions.setCurrent(VNET));
    });
    expect(result.current[0].keyring).toBeUndefined();
  });

  it("does not expose a keyring saved on another network", async () => {
    const account = makeStatefulAccount();
    addTestAccount(store, account);
    store.dispatch(networksActions.setCurrent(VNET));
    const { result } = renderHook(() => useGetKeyringSecretKey(), { store });

    await expect(result.current(account, "pq", PASSWORD)).rejects.toThrow(
      "Unknown keyring key: pq"
    );
  });

  it("encrypts and stores a single keyring secret", async () => {
    const account = makeStatefulAccount();
    const { result } = renderHook(() => useAddKeyringSecret(), { store });

    await act(() =>
      result.current({
        pkh: account.address.pkh,
        keyName: "rescue_key",
        secretKey: "SLsk-secret",
        password: PASSWORD,
      })
    );

    const encrypted =
      store.getState().accounts.keyringSecretKeys.mainnet![
        account.address.pkh
      ]!.rescue_key!;
    expect(await decrypt(encrypted, PASSWORD)).toBe("SLsk-secret");
  });
});
