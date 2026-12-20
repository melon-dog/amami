import { argon2idAsync } from "@noble/hashes/argon2.js";
import { CustomError } from "@amami/utils";

import { AES_MODE } from "./AES_MODE";
import { type KdfSpec } from "./types";

const BYTE_TO_BIT = 8;
// Use the full output of the hash to maximize the derived key's strength (sha256)
const KEY_SIZE = 32;

export const LEGACY_KDF_V1: KdfSpec = {
  alg: "pbkdf2-sha256",
  iterations: 10000, // https://github.com/trilitech/amami-v1/blob/main/src/utils/SecureStorage.res#L168
  passwordPadding: "pad32",
};

export const LEGACY_KDF_V2: KdfSpec = {
  alg: "pbkdf2-sha256",
  iterations: 600000, // https://en.wikipedia.org/wiki/PBKDF2
};

/**
 * Parameters used for new ciphertexts. Changing this value (or adding a new
 * algorithm above) migrates data lazily: old blobs keep their own `kdf` spec,
 * and `changeMnemonicPassword` re-encrypts every secret with the current one.
 *
 * Tests use a cheaper Argon2id cost so the suite does not pay ~1s per
 * encryption; the algorithm and the stored format are the same.
 */
export const CURRENT_KDF: KdfSpec =
  process.env.NODE_ENV === "test"
    ? { alg: "argon2id", m: 1024, t: 1, p: 1 }
    : { alg: "argon2id", m: 65536, t: 3, p: 1 };

export const KDF_UNSUPPORTED_ERROR = "Unsupported key derivation function.";

const KDF_DISPLAY_NAMES: Record<KdfSpec["alg"], string> = {
  "pbkdf2-sha256": "PBKDF2-SHA256",
  "pbkdf2-sha512": "PBKDF2-SHA512",
  argon2id: "Argon2id",
};

/** Human-readable name of the KDF behind a spec, for UI copy. */
export const kdfDisplayName = (spec: KdfSpec): string =>
  KDF_DISPLAY_NAMES[spec.alg];

export const assertSupportedKdf = (spec: KdfSpec) => {
  // Runtime check: a blob written by a newer Amami may carry an algorithm this
  // version does not know about.
  const supported: string[] = ["pbkdf2-sha256", "pbkdf2-sha512", "argon2id"];
  if (!supported.includes(spec.alg)) {
    throw new CustomError(`${KDF_UNSUPPORTED_ERROR} ${spec.alg}`);
  }
};

const normalizePassword = (password: string, spec: KdfSpec) =>
  spec.alg === "pbkdf2-sha256" && spec.passwordPadding === "pad32"
    ? Buffer.alloc(32, password, "utf-8")
    : Buffer.from(password, "utf-8");

const derivePasswordBasedKey = async (
  password: Buffer,
  salt: Uint8Array,
  iterations: number,
  hash: "SHA-256" | "SHA-512"
): Promise<CryptoKey> => {
  // PBKDF2 (Password Based Key Derivation Function 2) is typically used for deriving a cryptographic key from a password
  const algorithm = {
    name: "PBKDF2",
    salt,
    iterations,
    hash,
  };

  // brings raw password into the Web Cryptography API environment.
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(password),
    algorithm.name,
    false,
    ["deriveKey"]
  );

  return await crypto.subtle.deriveKey(
    algorithm,
    baseKey,
    { name: AES_MODE, length: KEY_SIZE * BYTE_TO_BIT },
    false,
    ["encrypt", "decrypt"]
  );
};

const deriveArgon2idKey = async (
  password: Buffer,
  salt: Uint8Array,
  spec: Extract<KdfSpec, { alg: "argon2id" }>
): Promise<CryptoKey> => {
  const rawKey = await argon2idAsync(
    new Uint8Array(password),
    new Uint8Array(salt),
    {
      m: spec.m,
      t: spec.t,
      p: spec.p,
      dkLen: KEY_SIZE,
    }
  );

  return crypto.subtle.importKey("raw", rawKey, { name: AES_MODE }, false, [
    "encrypt",
    "decrypt",
  ]);
};

export const deriveKeyFromPassword = async (
  password: string,
  salt: Uint8Array,
  spec: KdfSpec
): Promise<CryptoKey> => {
  assertSupportedKdf(spec);
  const normalizedPassword = normalizePassword(password, spec);

  switch (spec.alg) {
    case "pbkdf2-sha256":
      return derivePasswordBasedKey(normalizedPassword, salt, spec.iterations, "SHA-256");
    case "pbkdf2-sha512":
      return derivePasswordBasedKey(normalizedPassword, salt, spec.iterations, "SHA-512");
    case "argon2id":
      return deriveArgon2idKey(normalizedPassword, salt, spec);
  }
};
