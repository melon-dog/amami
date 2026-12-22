import {
  type AccountKeyScheme,
  type KeyringEntry,
  deriveKeySeed,
  deriveRescueKey,
  encodePublicKey,
  encodeSecretKey,
  getScheme,
} from "@amami/pq-crypto";
import { type MnemonicAccount } from "@amami/core";
import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import {
  type Bytes,
  type KeyringSecretEntry,
  type NetworkName,
  bytesToHex,
  deriveTzaAddress,
  generateBlsSecretKey,
  getPublicKeyPairFromSk,
  hexToBytes,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { generateSecretKey } from "@taquito/signer";

import { accountsActions } from "../slices/accounts";
import { type PreparedTzaAccount } from "../slices/accounts/State";
import { type AppDispatch } from "../store";

const randomBytes = (length: number): Bytes => {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
};

const DERIVATION_PATH = "44'/1729'/0'/0'";

export type ViennaGeneratedKey = {
  name: string;
  scheme: AccountKeyScheme;
  publicKey: string;
  secretKey: string;
};

/** Generates a fresh unencrypted key pair for a Vienna keyring entry. */
export const generateViennaKeyMaterial = async (
  name: string,
  scheme: AccountKeyScheme
): Promise<ViennaGeneratedKey> => {
  switch (scheme) {
    case "ed25519":
    case "secp256k1":
    case "p256": {
      const secretKey = generateSecretKey(randomBytes(32), DERIVATION_PATH, scheme);
      const { pk } = await getPublicKeyPairFromSk(secretKey);
      return { name, scheme, publicKey: pk, secretKey };
    }
    case "bls": {
      const secretKey = generateBlsSecretKey();
      const { pk } = await getPublicKeyPairFromSk(secretKey);
      return { name, scheme, publicKey: pk, secretKey };
    }
    case "ml-dsa-44": {
      const seed = deriveKeySeed({
        seed: randomBytes(32),
        scheme: "ml-dsa-44",
      });
      const pair = getScheme("ml-dsa-44").keygen(seed);
      return {
        name,
        scheme,
        publicKey: encodePublicKey(scheme, pair.publicKey),
        secretKey: encodeSecretKey(scheme, {
          sk: pair.secretKey,
          pk: pair.publicKey,
        }),
      };
    }
    case "slh-dsa-sha2-128s": {
      const pair = deriveRescueKey({ seed: randomBytes(32) });
      return {
        name,
        scheme,
        publicKey: encodePublicKey(scheme, pair.publicKey),
        secretKey: encodeSecretKey(scheme, {
          sk: pair.secretKey,
          pk: pair.publicKey,
        }),
      };
    }
  }
};

export const keyringEntriesFromGenerated = (
  keys: ViennaGeneratedKey[]
): KeyringEntry[] =>
  keys.map(({ name, scheme, publicKey }) => ({ name, scheme, publicKey }));

export type TzaAccountMaterial = {
  address: string;
  salt: Bytes;
  keys: ViennaGeneratedKey[];
};

export const prepareTzaAccount = async ({
  material,
  label,
  password,
}: {
  material: TzaAccountMaterial;
  label: string;
  password: string;
}): Promise<PreparedTzaAccount> => {
  const defaultKey = material.keys.find(key => key.name === "default");
  if (!defaultKey) {
    throw new CustomError('A keyring must contain a key named "default".');
  }
  const encryptedSecretKey = await encrypt(defaultKey.secretKey, password);
  const encryptedKeyringSecretKeys = Object.fromEntries(
    await Promise.all(
      material.keys
        .filter(key => key.name !== "default")
        .map(async key => [key.name, await encrypt(key.secretKey, password)])
    )
  ) as Record<string, EncryptedData>;

  return {
    account: {
      type: "secret_key",
      curve: "ed25519",
      label,
      pk: defaultKey.publicKey,
      address: { type: "implicit", pkh: material.address },
      keyring: { keys: keyringEntriesFromGenerated(material.keys) },
      keyringSalt: bytesToHex(material.salt),
    },
    encryptedSecretKey,
    encryptedKeyringSecretKeys,
  };
};

/**
 * Saves a seed-derived pending `tza` account: the mnemonic group entry with its
 * public keyring, the counterfactual salt and the encrypted keyring secrets.
 * The seed phrase is its backup, the secrets are only cached locally.
 */
export const saveMnemonicTzaAccount =
  ({
    mnemonic,
    label,
    keys,
    salt,
    derivationPath,
    derivationPathTemplate,
    seedFingerPrint,
    password,
    networkName,
  }: {
    mnemonic: string;
    label: string;
    keys: ViennaGeneratedKey[];
    /** Hex salt of the counterfactual address. */
    salt: string;
    derivationPath: string;
    derivationPathTemplate: string;
    seedFingerPrint: string;
    password: string;
    networkName: NetworkName;
  }) =>
  async (dispatch: AppDispatch) => {
    const defaultKey = keys.find(key => key.name === "default");
    if (!defaultKey) {
      throw new CustomError('A keyring must contain a key named "default".');
    }
    const keyring = { keys: keyringEntriesFromGenerated(keys) };
    const pkh = deriveTzaAddress(
      keys.map(({ name, publicKey }) => ({ name, publicKey })),
      hexToBytes(salt)
    );
    const account: MnemonicAccount = {
      type: "mnemonic",
      curve: "ed25519",
      label,
      pk: defaultKey.publicKey,
      address: { type: "implicit", pkh },
      keyring,
      pendingInit: { networkName, salt },
      derivationPath,
      derivationPathTemplate,
      seedFingerPrint,
      isVerified: true,
    };

    dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: seedFingerPrint,
        accounts: [account],
        encryptedMnemonic: await encrypt(mnemonic, password),
      })
    );
    dispatch(
      accountsActions.setAccountKeyring({ networkName, pkh, keyring })
    );
    for (const key of keys) {
      dispatch(
        accountsActions.addKeyringSecretKey({
          networkName,
          pkh,
          keyName: key.name,
          encryptedSecretKey: await encrypt(key.secretKey, password),
        })
      );
    }

    return pkh;
  };

/**
 * Saves an initialized `tza` account, its encrypted key material and its
 * network-scoped keyring metadata. Replaces the pending entry for the address.
 */
export const savePreparedTzaAccount =
  (prepared: PreparedTzaAccount, networkName: NetworkName) =>
  (dispatch: AppDispatch) => {
    const pkh = prepared.account.address.pkh;
    const { keyring, keyringSalt: _draftSalt, ...withPending } = prepared.account;
    if (!keyring) {
      throw new CustomError("Missing keyring metadata for the tza account.");
    }
    let storedAccount = withPending;
    if (storedAccount.type === "mnemonic" && storedAccount.pendingInit) {
      const { pendingInit: _pendingInit, ...rest } = storedAccount;
      storedAccount = rest;
    }
    dispatch(accountsActions.upsertAccount(storedAccount));
    // Seed-derived accounts keep every keyring secret under the keyring map.
    if (storedAccount.type !== "mnemonic") {
      dispatch(
        accountsActions.addSecretKey({
          pkh,
          encryptedSecretKey: prepared.encryptedSecretKey,
        })
      );
    }
    for (const [keyName, encryptedSecretKey] of Object.entries(
      prepared.encryptedKeyringSecretKeys
    )) {
      dispatch(
        accountsActions.addKeyringSecretKey({
          networkName,
          pkh,
          keyName,
          encryptedSecretKey,
        })
      );
    }
    dispatch(
      accountsActions.setAccountKeyring({
        networkName,
        pkh,
        keyring,
      })
    );
    return Promise.resolve();
  };

/** Decrypts every keyring entry of a persisted `tza` draft for `Init_account`. */
export const decryptPreparedTzaAccountKeys = async (
  prepared: PreparedTzaAccount,
  password: string
): Promise<KeyringSecretEntry[]> => {
  const keyring = prepared.account.keyring;
  if (!keyring) {
    throw new CustomError("Missing keyring metadata for the tza draft.");
  }
  return Promise.all(
    keyring.keys.map(async key => {
      const secretKey =
        key.name === "default"
          ? await decrypt(prepared.encryptedSecretKey, password)
          : await decrypt(
              prepared.encryptedKeyringSecretKeys[key.name] ??
                (() => {
                  throw new CustomError(
                    `Missing encrypted secret for keyring key "${key.name}".`
                  );
                })(),
              password
            );
      return {
        name: key.name,
        scheme: key.scheme,
        publicKey: key.publicKey,
        secretKey,
      };
    })
  );
};

export const toKeyringSecretEntry = (
  key: ViennaGeneratedKey
): KeyringSecretEntry => key;
