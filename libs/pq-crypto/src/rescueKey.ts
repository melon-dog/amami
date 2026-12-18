import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import { CustomError } from "@amami/utils";

import { INVALID_RESCUE_KEY_EXPORT_ERROR } from "./errors";
import { decodeSecretKey, encodePublicKey, encodeSecretKey } from "./keyCodec";
import { getScheme } from "./registry";
import { type Bytes, type KeyPair, type SchemeId } from "./types";

/** Vienna requires the rescue key to be an SLH-DSA-SHA2-128s (`tz6`) key. */
export const RESCUE_KEY_SCHEME: SchemeId = "slh-dsa-sha2-128s";
export const RESCUE_KEY_FORMAT_VERSION = 1;

/**
 * Offline export format for the rescue key. SLH-DSA is stateless, so unlike
 * the abandoned draft LMS design it carries no one-time leaf index. The secret
 * key is encrypted with the user's export password and never stored in the
 * standard wallet keystore.
 */
export type AmamiRescueKeyV1 = {
  version: typeof RESCUE_KEY_FORMAT_VERSION;
  scheme: typeof RESCUE_KEY_SCHEME;
  /** Base58Check-encoded `SLpk` public key. */
  publicKey: string;
  /** Password-encrypted `SLsk` secret key. */
  encryptedSecretKey: EncryptedData;
  label?: string;
};

export type DeriveRescueKeyParams = {
  /** Seed bytes, at least 32 bytes long. */
  seed: Bytes;
};

/**
 * Generates the deterministic SLH-DSA-SHA2-128s key pair used as an account
 * rescue key, following Octez's seed derivation.
 */
export const deriveRescueKey = ({ seed }: DeriveRescueKeyParams): KeyPair =>
  getScheme(RESCUE_KEY_SCHEME).keygen(seed);

export type CreateRescueKeyExportParams = DeriveRescueKeyParams & {
  /** Password used to encrypt the exported secret key. */
  password: string;
  label?: string;
};

export type CreateRescueKeyExportFromSecretKeyParams = {
  /** Base58Check-encoded `SLsk` secret key. */
  secretKey: string;
  /** Base58Check-encoded `SLpk` public key expected to match the secret key. */
  publicKey: string;
  password: string;
  label?: string;
};

/**
 * Encrypts an existing SLH-DSA secret key into the offline export format,
 * checking that it matches the expected rescue public key.
 */
export const createRescueKeyExportFromSecretKey = async ({
  secretKey,
  publicKey,
  password,
  label,
}: CreateRescueKeyExportFromSecretKeyParams): Promise<AmamiRescueKeyV1> => {
  const { sk, pk } = decodeSecretKey(RESCUE_KEY_SCHEME, secretKey);
  if (encodePublicKey(RESCUE_KEY_SCHEME, pk) !== publicKey) {
    throw new CustomError(INVALID_RESCUE_KEY_EXPORT_ERROR);
  }
  return {
    version: RESCUE_KEY_FORMAT_VERSION,
    scheme: RESCUE_KEY_SCHEME,
    publicKey,
    encryptedSecretKey: await encrypt(
      encodeSecretKey(RESCUE_KEY_SCHEME, { sk, pk }),
      password
    ),
    ...(label === undefined ? {} : { label }),
  };
};

export const createRescueKeyExport = async ({
  seed,
  password,
  label,
}: CreateRescueKeyExportParams): Promise<AmamiRescueKeyV1> => {
  const keyPair = deriveRescueKey({ seed });
  return createRescueKeyExportFromSecretKey({
    secretKey: encodeSecretKey(RESCUE_KEY_SCHEME, {
      sk: keyPair.secretKey,
      pk: keyPair.publicKey,
    }),
    publicKey: encodePublicKey(RESCUE_KEY_SCHEME, keyPair.publicKey),
    password,
    ...(label === undefined ? {} : { label }),
  });
};

export type ImportedRescueKey = {
  keyPair: KeyPair;
  publicKey: string;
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

const parseRescueKeyExport = (value: unknown): AmamiRescueKeyV1 => {
  if (typeof value !== "object" || value === null) {
    throw new CustomError(INVALID_RESCUE_KEY_EXPORT_ERROR);
  }
  const candidate = value as Record<string, unknown>;
  if (
    candidate.version !== RESCUE_KEY_FORMAT_VERSION ||
    candidate.scheme !== RESCUE_KEY_SCHEME ||
    typeof candidate.publicKey !== "string" ||
    !isEncryptedData(candidate.encryptedSecretKey) ||
    (candidate.label !== undefined && typeof candidate.label !== "string")
  ) {
    throw new CustomError(INVALID_RESCUE_KEY_EXPORT_ERROR);
  }
  return candidate as AmamiRescueKeyV1;
};

/**
 * Decrypts an offline rescue key export and checks that the decrypted secret
 * key matches the exported public key.
 */
export const importRescueKeyExport = async (
  serialized: string,
  password: string
): Promise<ImportedRescueKey> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new CustomError(INVALID_RESCUE_KEY_EXPORT_ERROR);
  }
  const exported = parseRescueKeyExport(parsed);
  const secretKey = await decrypt(exported.encryptedSecretKey, password);
  const { sk, pk } = decodeSecretKey(RESCUE_KEY_SCHEME, secretKey);
  if (encodePublicKey(RESCUE_KEY_SCHEME, pk) !== exported.publicKey) {
    throw new CustomError(INVALID_RESCUE_KEY_EXPORT_ERROR);
  }
  return {
    keyPair: { scheme: RESCUE_KEY_SCHEME, publicKey: pk, secretKey: sk },
    publicKey: exported.publicKey,
    ...(exported.label === undefined ? {} : { label: exported.label }),
  };
};
