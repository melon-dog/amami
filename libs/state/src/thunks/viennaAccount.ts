import {
  type AccountKeyScheme,
  type KeyringEntry,
  deriveKeySeed,
  deriveRescueKey,
  encodePublicKey,
  encodeSecretKey,
  getScheme,
} from "@amami/pq-crypto";
import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import {
  type Bytes,
  type KeyringSecretEntry,
  type NetworkName,
  bytesToHex,
  deriveTzaAddress,
  generateBlsSecretKey,
  getPublicKeyPairFromSk,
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

/**
 * Generates a fresh `tza` keyring with a post-quantum default key
 * (ML-DSA-44) and the mandatory SLH-DSA rescue key.
 */
export const generateTzaAccountMaterial = async (): Promise<TzaAccountMaterial> => {
  const keys: ViennaGeneratedKey[] = [
    await generateViennaKeyMaterial("default", "ml-dsa-44"),
    await generateViennaKeyMaterial("rescue_key", "slh-dsa-sha2-128s"),
  ];
  const salt = randomBytes(16);
  const address = deriveTzaAddress(
    keys.map(({ name, publicKey }) => ({ name, publicKey })),
    salt
  );
  return { address, salt, keys };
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
 * Saves an initialized `tza` account, its encrypted key material and its
 * network-scoped keyring metadata, then removes the pending draft.
 */
export const savePreparedTzaAccount =
  (prepared: PreparedTzaAccount, networkName: NetworkName) =>
  (dispatch: AppDispatch) => {
    const pkh = prepared.account.address.pkh;
    const { keyring, keyringSalt, ...storedAccount } = prepared.account;
    if (!keyring) {
      throw new CustomError("Missing keyring metadata for the tza account.");
    }
    dispatch(accountsActions.addAccount(storedAccount));
    dispatch(
      accountsActions.addSecretKey({
        pkh,
        encryptedSecretKey: prepared.encryptedSecretKey,
      })
    );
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
        keyringSalt,
      })
    );
    dispatch(accountsActions.removeTzaDraft({ networkName }));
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
