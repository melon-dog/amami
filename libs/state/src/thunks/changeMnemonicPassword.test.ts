import { type MnemonicAccount, mockImplicitAccount, mockSecretKeyAccount } from "@amami/core";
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

beforeAll(async () => {
  fingerPrint1 = generateHash();
  await new Promise(resolve => setTimeout(resolve, 1000)); // make sure the fingerprints are different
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

  it("re-encrypts the social passphrase with the new password", async () => {
    const socialPassphrase = "my social passphrase";
    store.dispatch(
      accountsActions.setSocialPassphrase({
        encrypted: await encrypt(socialPassphrase, currentPassword),
      })
    );

    const action = await store.dispatch<any>(
      changeMnemonicPassword({ currentPassword, newPassword })
    );

    expect(action.type).toEqual("accounts/changeMnemonicPassword/fulfilled");
    const { newEncryptedSocialPassphrase } = action.payload;
    await expect(decrypt(newEncryptedSocialPassphrase, newPassword)).resolves.toEqual(
      socialPassphrase
    );
    expect(store.getState().accounts.socialPassphrase).toEqual(newEncryptedSocialPassphrase);
  });

  it("re-encrypts secret keys with the new master password", async () => {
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
});
