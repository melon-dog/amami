import { CustomError } from "@amami/utils";

import {
  DUPLICATE_KEYRING_NAME_ERROR,
  INVALID_KEYRING_NAME_ERROR,
  INVALID_KEYRING_SCHEME_ERROR,
  INVALID_RESCUE_KEY_SCHEME_ERROR,
  KEYRING_FULL_ERROR,
  MISSING_DEFAULT_KEY_ERROR,
  MISSING_RESCUE_KEY_ERROR,
} from "./errors";
import { RESCUE_KEY_SCHEME } from "./rescueKey";
import { type SchemeId } from "./types";

/** Matches Octez protocol Vienna `Authenticator_repr.max_keys`. */
export const MAX_KEYRING_ENTRIES = 10;
/** Matches Octez protocol Vienna `Authenticator_repr.max_key_name_bytes`. */
export const MAX_KEY_NAME_BYTES = 31;

export const DEFAULT_KEY_NAME = "default";
export const RESCUE_KEY_NAME = "rescue_key";

/**
 * Account key schemes accepted in a Vienna keyring: tz1-tz4 classical keys,
 * tz5 (ML-DSA-44) and tz6 (SLH-DSA-SHA2-128s).
 */
export type AccountKeyScheme = "ed25519" | "secp256k1" | "p256" | "bls" | SchemeId;

export const VIENNA_KEYRING_SCHEMES: readonly AccountKeyScheme[] = [
  "ed25519",
  "secp256k1",
  "p256",
  "bls",
  "ml-dsa-44",
  "slh-dsa-sha2-128s",
];

export type KeyringEntry = {
  /** Key name; distinct within the keyring, `[a-zA-Z0-9_-]`, at most 31 bytes. */
  name: string;
  scheme: AccountKeyScheme;
  /** Tezos Base58Check public key (`edpk`, `sppk`, `p2pk`, `BLpk`, `mdpk`, `SLpk`). */
  publicKey: string;
};

export type Keyring = {
  keys: KeyringEntry[];
};

const KEY_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const isValidKeyName = (name: string): boolean =>
  name.length >= 1 && name.length <= MAX_KEY_NAME_BYTES && KEY_NAME_PATTERN.test(name);

const assertValidKeyName = (name: string) => {
  if (!isValidKeyName(name)) {
    throw new CustomError(INVALID_KEYRING_NAME_ERROR);
  }
};

const assertSupportedKeyringScheme = (scheme: AccountKeyScheme) => {
  if (!VIENNA_KEYRING_SCHEMES.includes(scheme)) {
    throw new CustomError(`${INVALID_KEYRING_SCHEME_ERROR} ${scheme}`);
  }
};

const assertValidRescueKeyEntry = (entry: KeyringEntry) => {
  if (entry.name === RESCUE_KEY_NAME && entry.scheme !== RESCUE_KEY_SCHEME) {
    throw new CustomError(INVALID_RESCUE_KEY_SCHEME_ERROR);
  }
};

/**
 * Adds one key to the keyring without mutating the input. Completeness
 * (`default` and `rescue_key` entries) is checked by {@link assertValidKeyring}.
 */
export const addKeyringKey = (keyring: Keyring, entry: KeyringEntry): Keyring => {
  if (keyring.keys.length >= MAX_KEYRING_ENTRIES) {
    throw new CustomError(KEYRING_FULL_ERROR);
  }
  assertValidKeyName(entry.name);
  assertSupportedKeyringScheme(entry.scheme);
  assertValidRescueKeyEntry(entry);
  if (keyring.keys.some(existing => existing.name === entry.name)) {
    throw new CustomError(DUPLICATE_KEYRING_NAME_ERROR);
  }
  return { keys: [...keyring.keys, entry] };
};

export const getKeyringKey = (keyring: Keyring, name: string): KeyringEntry | undefined =>
  keyring.keys.find(key => key.name === name);

export const getDefaultKey = (keyring: Keyring): KeyringEntry | undefined =>
  getKeyringKey(keyring, DEFAULT_KEY_NAME);

export const getRescueKey = (keyring: Keyring): KeyringEntry | undefined =>
  getKeyringKey(keyring, RESCUE_KEY_NAME);

/**
 * Validates the invariants Octez enforces when registering a keyring in Vienna:
 * at most 10 keys, valid distinct names, a `default` key, and a `rescue_key`
 * key using SLH-DSA-SHA2-128s.
 */
export const assertValidKeyring = (keyring: Keyring): void => {
  if (keyring.keys.length > MAX_KEYRING_ENTRIES) {
    throw new CustomError(KEYRING_FULL_ERROR);
  }
  const names = new Set<string>();
  for (const entry of keyring.keys) {
    assertValidKeyName(entry.name);
    assertSupportedKeyringScheme(entry.scheme);
    assertValidRescueKeyEntry(entry);
    if (names.has(entry.name)) {
      throw new CustomError(DUPLICATE_KEYRING_NAME_ERROR);
    }
    names.add(entry.name);
  }
  if (!names.has(DEFAULT_KEY_NAME)) {
    throw new CustomError(MISSING_DEFAULT_KEY_ERROR);
  }
  if (!names.has(RESCUE_KEY_NAME)) {
    throw new CustomError(MISSING_RESCUE_KEY_ERROR);
  }
};
