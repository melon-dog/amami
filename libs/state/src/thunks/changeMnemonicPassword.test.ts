import {
  type MnemonicAccount,
  mockImplicitAccount,
  mockLedgerAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import { mnemonic1, mnemonic2 } from "@amami/test-utils";
import { generateHash } from "@amami/tezos";

import { changeMnemonicPassword } from "./changeMnemonicPassword";
import { accountsActions } from "../slices/accounts/accounts";
import { type AmamiStore, makeStore } from "../store";
import { addTestAccount } from "../testUtils";

const currentPassword = "currentPassword";
const newPassword = "newPassword";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

let fingerPrint1: string;
let fingerPrint2: string;

beforeAll(() => {
  fingerPrint1 = generateHash();
  fingerPrint2 = generateHash();
});

beforeEach(async () => {
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: fingerPrint1,
      accounts: [
        mockImplicitAccount(0, undefined, fingerPrint1, "Mnemonic 1.1"),
        mockImplicitAccount(1, undefined, fingerPrint1, "Mnemonic 1.2"),
      ] as MnemonicAccount[],
      encryptedMnemonic: await encrypt(mnemonic1, currentPassword),
    })
  );

  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: fingerPrint2,
      accounts: [
        mockImplicitAccount(4, undefined, fingerPrint2, "Mnemonic 2"),
      ] as MnemonicAccount[],
      encryptedMnemonic: await encrypt(mnemonic2, currentPassword),
    })
  );
});

describe("changeMnemonicPassword", () => {
  it("should update password", async () => {
    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );
    expect(action.type).toEqual("accounts/changeMnemonicPassword/fulfilled");

    const { newEncryptedMnemonics } = action.payload;

    // For mnemonic1
    const encryptedMnemonic1 = newEncryptedMnemonics[fingerPrint1] as EncryptedData;
    const decryptedMnemonic1 = await decrypt(encryptedMnemonic1, newPassword);
    expect(decryptedMnemonic1).toEqual(mnemonic1);
    // For mnemonic2
    const encryptedMnemonic2 = newEncryptedMnemonics[fingerPrint2] as EncryptedData;
    const decryptedMnemonic2 = await decrypt(encryptedMnemonic2, newPassword);
    expect(decryptedMnemonic2).toEqual(mnemonic2);
  });

  it("re-encrypts secret keys with the new password", async () => {
    const secretKey = "secret-key-content";
    const secretAccount = mockSecretKeyAccount(3);

    addTestAccount(store, secretAccount);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: secretAccount.address.pkh,
        encryptedSecretKey: await encrypt(secretKey, currentPassword),
      })
    );

    await store.dispatch<any>(changeMnemonicPassword({ currentPassword, newPassword }));

    const encryptedSecretKey = store.getState().accounts.secretKeys[secretAccount.address.pkh];
    expect(encryptedSecretKey).toBeDefined();

    await expect(decrypt(encryptedSecretKey as EncryptedData, newPassword)).resolves.toEqual(
      secretKey
    );
  });

  it("returns the re-encrypted secret keys in the payload", async () => {
    const secretKey = "secret-key-content";
    const secretAccount = mockSecretKeyAccount(3);

    addTestAccount(store, secretAccount);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: secretAccount.address.pkh,
        encryptedSecretKey: await encrypt(secretKey, currentPassword),
      })
    );

    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    expect(action.type).toEqual("accounts/changeMnemonicPassword/fulfilled");
    expect(Object.keys(action.payload.newEncryptedSecretKeys)).toEqual([
      secretAccount.address.pkh,
    ]);
  });

  it("does not update anything when a secret key cannot be decrypted", async () => {
    const secretAccount = mockSecretKeyAccount(3);
    const previousEncryptedSecretKey = await encrypt("secret-key-content", "anotherPassword");

    addTestAccount(store, secretAccount);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: secretAccount.address.pkh,
        encryptedSecretKey: previousEncryptedSecretKey,
      })
    );

    const previousEncryptedMnemonic = store.getState().accounts.seedPhrases[fingerPrint1];

    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    expect(action.type).toEqual("accounts/changeMnemonicPassword/rejected");
    expect(store.getState().accounts.seedPhrases[fingerPrint1]).toEqual(
      previousEncryptedMnemonic
    );
    expect(store.getState().accounts.secretKeys[secretAccount.address.pkh]).toEqual(
      previousEncryptedSecretKey
    );
  });

  it("should throw with old password", async () => {
    const action: {
      type: string;
      payload: { newEncryptedMnemonics: Record<string, EncryptedData | undefined> };
    } = await store.dispatch<any>(changeMnemonicPassword({ currentPassword, newPassword }));

    expect(action.type).toEqual("accounts/changeMnemonicPassword/fulfilled");
    const { newEncryptedMnemonics } = action.payload;

    // For mnemonic1
    const encryptedMnemonic1 = newEncryptedMnemonics[fingerPrint1] as EncryptedData;
    await expect(decrypt(encryptedMnemonic1, currentPassword)).rejects.toThrow(
      "Error decrypting data"
    );
    // For mnemonic2
    const encryptedMnemonic2 = newEncryptedMnemonics[fingerPrint2] as EncryptedData;
    await expect(decrypt(encryptedMnemonic2, currentPassword)).rejects.toThrow(
      "Error decrypting data"
    );
  });

  it("changes the password for a secret-key-only wallet", async () => {
    store.dispatch(accountsActions.reset());

    const secretKey = "secret-key-content";
    const secretAccount = mockSecretKeyAccount(3);
    addTestAccount(store, secretAccount);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: secretAccount.address.pkh,
        encryptedSecretKey: await encrypt(secretKey, currentPassword),
      })
    );

    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    expect(action.type).toEqual("accounts/changeMnemonicPassword/fulfilled");

    const encryptedSecretKey = store.getState().accounts.secretKeys[secretAccount.address.pkh];
    await expect(decrypt(encryptedSecretKey as EncryptedData, newPassword)).resolves.toEqual(
      secretKey
    );
  });

  it("rejects when there are no local keys", async () => {
    store.dispatch(accountsActions.reset());
    addTestAccount(store, mockLedgerAccount(3));

    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    expect(action.type).toEqual("accounts/changeMnemonicPassword/rejected");
    expect(action.error.message).toContain("No local keys to update.");
  });

  it("rejects when a credential is added while updating", async () => {
    const secretAccount = mockSecretKeyAccount(3);
    const encryptedSecretKey = await encrypt("secret-key-content", currentPassword);

    const actionPromise = store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    addTestAccount(store, secretAccount);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: secretAccount.address.pkh,
        encryptedSecretKey,
      })
    );

    const action = await actionPromise;

    expect(action.type).toEqual("accounts/changeMnemonicPassword/rejected");
    expect(action.error.message).toContain(
      "Accounts changed while the password was being updated."
    );
    expect(store.getState().accounts.secretKeys[secretAccount.address.pkh]).toEqual(
      encryptedSecretKey
    );
  });

  it("rejects when a credential is removed while updating", async () => {
    const secretAccount = mockSecretKeyAccount(3);
    const encryptedSecretKey = await encrypt("secret-key-content", currentPassword);

    addTestAccount(store, secretAccount);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: secretAccount.address.pkh,
        encryptedSecretKey,
      })
    );

    const actionPromise = store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    store.dispatch(accountsActions.removeAccount(secretAccount));

    const action = await actionPromise;

    expect(action.type).toEqual("accounts/changeMnemonicPassword/rejected");
    expect(action.error.message).toContain(
      "Accounts changed while the password was being updated."
    );
    expect(store.getState().accounts.secretKeys[secretAccount.address.pkh]).toBeUndefined();
  });
  it("re-encrypts keyring secret keys with the new password", async () => {
    const pkh = "tz1KeyringSecretTest";
    const rescueSecret = "SLsk-rescue-secret";
    const pqSecret = "mdsk-pq-secret";
    addTestAccount(store, mockSecretKeyAccount(9));
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh,
        keyName: "pq",
        encryptedSecretKey: await encrypt(pqSecret, currentPassword),
      })
    );
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh,
        keyName: "rescue_key",
        encryptedSecretKey: await encrypt(rescueSecret, currentPassword),
      })
    );

    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    expect(action.type).toEqual("accounts/changeMnemonicPassword/fulfilled");
    const encrypted = store.getState().accounts.keyringSecretKeys.mainnet![pkh]!;
    await expect(decrypt(encrypted.pq as EncryptedData, newPassword)).resolves.toEqual(
      pqSecret
    );
    await expect(
      decrypt(encrypted.rescue_key as EncryptedData, newPassword)
    ).resolves.toEqual(rescueSecret);
    expect(action.payload.newEncryptedKeyringSecretKeys).toEqual({
      mainnet: { [pkh]: encrypted },
    });
  });

  it("re-encrypts pending tza drafts with the new password", async () => {
    const encryptedSecretKey = await encrypt("mdsk-secret", currentPassword);
    const encryptedRescueKey = await encrypt("SLsk-rescue", currentPassword);
    const draft = {
      account: {
        ...mockSecretKeyAccount(4),
        keyring: {
          keys: [
            { name: "default", scheme: "ml-dsa-44", publicKey: "mdpk1" },
            { name: "rescue_key", scheme: "slh-dsa-sha2-128s", publicKey: "SLpk1" },
          ],
        },
        keyringSalt: "aabb",
      },
      encryptedSecretKey,
      encryptedKeyringSecretKeys: { rescue_key: encryptedRescueKey },
    } as any;
    store.dispatch(
      accountsActions.saveTzaDraft({ networkName: "mainnet", draft })
    );

    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    expect(action.type).toEqual("accounts/changeMnemonicPassword/fulfilled");
    const migratedDraft = store.getState().accounts.tzaDrafts.mainnet!;
    expect(
      await decrypt(migratedDraft.encryptedSecretKey, newPassword)
    ).toBe("mdsk-secret");
    expect(
      await decrypt(
        migratedDraft.encryptedKeyringSecretKeys.rescue_key,
        newPassword
      )
    ).toBe("SLsk-rescue");
  });

  it("re-encrypts pending keyring secrets with the new password", async () => {
    const pkh = "tz1PendingSecretTest";
    const encryptedSecretKey = await encrypt("pending-secret", currentPassword);
    store.dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName: "mainnet",
        pkh,
        keyName: "added",
        publicKey: "edpk1pending",
        encryptedSecretKey,
      })
    );

    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    expect(action.type).toEqual("accounts/changeMnemonicPassword/fulfilled");
    const pending =
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[pkh]
        ?.added;
    expect(pending?.publicKey).toBe("edpk1pending");
    expect(
      await decrypt(pending!.encryptedSecretKey, newPassword)
    ).toBe("pending-secret");
    expect(action.payload.newEncryptedPendingKeyringSecrets).toEqual({
      mainnet: { [pkh]: { added: pending } },
    });
  });
});
