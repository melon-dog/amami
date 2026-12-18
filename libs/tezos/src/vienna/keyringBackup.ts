import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import {
  type AccountKeyScheme,
  VIENNA_KEYRING_SCHEMES,
  decodeSecretKey,
  encodePublicKey,
  encodeSecretKey,
} from "@amami/pq-crypto";
import { InMemorySigner } from "@taquito/signer";
import { CustomError } from "@amami/utils";

export const KEYRING_KEY_EXPORT_VERSION = 1 as const;
export const INVALID_KEYRING_KEY_EXPORT_ERROR =
  "Invalid keyring key export file.";

/**
 * Offline encrypted export of any Vienna keyring secret (classic or PQ).
 * The public key and scheme are stored alongside the password-encrypted
 * secret key; imports verify that the decrypted secret derives the same key.
 */
export type AmamiKeyringKeyV1 = {
  version: typeof KEYRING_KEY_EXPORT_VERSION;
  scheme: AccountKeyScheme;
  publicKey: string;
  encryptedSecretKey: EncryptedData;
  label?: string;
};

const isEncryptedData = (value: unknown): value is EncryptedData => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.iv === "string" &&
    typeof candidate.salt === "string" &&
    typeof candidate.data === "string"
  );
};

const isAccountKeyScheme = (value: unknown): value is AccountKeyScheme =>
  typeof value === "string" &&
  VIENNA_KEYRING_SCHEMES.includes(value as AccountKeyScheme);

const normalizeSecretKey = async (
  scheme: AccountKeyScheme,
  secretKey: string
): Promise<{ secretKey: string; publicKey: string }> => {
  if (scheme === "ml-dsa-44" || scheme === "slh-dsa-sha2-128s") {
    const { sk, pk } = decodeSecretKey(scheme, secretKey);
    return {
      secretKey: encodeSecretKey(scheme, { sk, pk }),
      publicKey: encodePublicKey(scheme, pk),
    };
  }
  const signer = new InMemorySigner(secretKey);
  return {
    secretKey,
    publicKey: await signer.publicKey(),
  };
};

export type CreateKeyringKeyExportFromSecretKeyParams = {
  secretKey: string;
  scheme: AccountKeyScheme;
  publicKey: string;
  password: string;
  label?: string;
};

/**
 * Encrypts any keyring secret key into the offline Amami key backup format,
 * checking that the secret derives the expected public key first.
 */
export const createKeyringKeyExportFromSecretKey = async ({
  secretKey,
  scheme,
  publicKey,
  password,
  label,
}: CreateKeyringKeyExportFromSecretKeyParams): Promise<AmamiKeyringKeyV1> => {
  const normalized = await normalizeSecretKey(scheme, secretKey).catch(() => {
    throw new CustomError(INVALID_KEYRING_KEY_EXPORT_ERROR);
  });
  if (normalized.publicKey !== publicKey) {
    throw new CustomError(INVALID_KEYRING_KEY_EXPORT_ERROR);
  }
  return {
    version: KEYRING_KEY_EXPORT_VERSION,
    scheme,
    publicKey,
    encryptedSecretKey: await encrypt(normalized.secretKey, password),
    ...(label === undefined ? {} : { label }),
  };
};

const parseKeyringKeyExport = (value: unknown): AmamiKeyringKeyV1 => {
  if (typeof value !== "object" || value === null) {
    throw new CustomError(INVALID_KEYRING_KEY_EXPORT_ERROR);
  }
  const candidate = value as Record<string, unknown>;
  if (
    candidate.version !== KEYRING_KEY_EXPORT_VERSION ||
    !isAccountKeyScheme(candidate.scheme) ||
    typeof candidate.publicKey !== "string" ||
    !isEncryptedData(candidate.encryptedSecretKey) ||
    (candidate.label !== undefined && typeof candidate.label !== "string")
  ) {
    throw new CustomError(INVALID_KEYRING_KEY_EXPORT_ERROR);
  }
  return candidate as AmamiKeyringKeyV1;
};

export type ImportedKeyringKey = {
  scheme: AccountKeyScheme;
  publicKey: string;
  secretKey: string;
  label?: string;
};

/**
 * Decrypts an offline keyring key backup and verifies that the secret key
 * derives the exported public key.
 */
export const importKeyringKeyExport = async (
  serialized: string,
  password: string
): Promise<ImportedKeyringKey> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new CustomError(INVALID_KEYRING_KEY_EXPORT_ERROR);
  }
  const exported = parseKeyringKeyExport(parsed);
  let decrypted: string;
  try {
    decrypted = await decrypt(exported.encryptedSecretKey, password);
  } catch {
    throw new CustomError(INVALID_KEYRING_KEY_EXPORT_ERROR);
  }
  const normalized = await normalizeSecretKey(exported.scheme, decrypted).catch(
    () => {
      throw new CustomError(INVALID_KEYRING_KEY_EXPORT_ERROR);
    }
  );
  if (normalized.publicKey !== exported.publicKey) {
    throw new CustomError(INVALID_KEYRING_KEY_EXPORT_ERROR);
  }
  return {
    scheme: exported.scheme,
    publicKey: exported.publicKey,
    secretKey: normalized.secretKey,
    ...(exported.label === undefined ? {} : { label: exported.label }),
  };
};
