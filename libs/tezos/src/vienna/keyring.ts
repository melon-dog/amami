import { blake2b } from "@noble/hashes/blake2.js";
import { type MichelsonValue, valueEncoder } from "@taquito/local-forging";
import { CustomError, encodeBase58Check } from "@amami/utils";

import {
  TZA_HASH_PREFIX,
  bytesToHex,
  concatBytesList,
  encodePublicKeyBytes,
  hexToBytes,
} from "./codec";

export const KEYRING_CODE_HASH_DOMAIN = "tezos:native-keyring:1";
export const KEYRING_CODE_HASH_BYTES = blake2b(
  new TextEncoder().encode(KEYRING_CODE_HASH_DOMAIN),
  { dkLen: 32 }
);

export type KeyringKey = {
  name: string;
  publicKey: string;
};

export const MAX_KEYRING_PROTOCOL_KEYS = 10;

/** Storage Micheline of a Vienna keyring: a sequence of `Pair name pk_bytes`. */
export const keyringStorageMicheline = (keys: KeyringKey[]): MichelsonValue[] =>
  keys.map(({ name, publicKey }) => ({
    prim: "Pair",
    args: [
      { string: name },
      { bytes: bytesToHex(encodePublicKeyBytes(publicKey)) },
    ],
  }));

export const encodeMicheline = (value: MichelsonValue): Uint8Array =>
  hexToBytes(valueEncoder(value));

export const keyringStorageBytes = (keys: KeyringKey[]): Uint8Array =>
  encodeMicheline(keyringStorageMicheline(keys));

export const authenticatorHashOfStorageBytes = (storageBytes: Uint8Array): Uint8Array =>
  blake2b(concatBytesList([KEYRING_CODE_HASH_BYTES, storageBytes]), { dkLen: 32 });

export type KeyringStorage = {
  micheline: MichelsonValue[];
  bytes: Uint8Array;
  authenticatorHash: Uint8Array;
};

export const encodeKeyringStorage = (keys: KeyringKey[]): KeyringStorage => {
  const micheline = keyringStorageMicheline(keys);
  const bytes = encodeMicheline(micheline);
  return { micheline, bytes, authenticatorHash: authenticatorHashOfStorageBytes(bytes) };
};

/** `tza = Blake2b-20(keyring_code_hash || storage_bytes || salt)` with the `tza` prefix. */
export const deriveTzaAddress = (keys: KeyringKey[], salt: Uint8Array): string => {
  const { bytes } = encodeKeyringStorage(keys);
  const hash = blake2b(concatBytesList([KEYRING_CODE_HASH_BYTES, bytes, salt]), {
    dkLen: 20,
  });
  return encodeBase58Check(TZA_HASH_PREFIX, hash);
};

export type ProvenKeyringEntry = KeyringKey & {
  /** Raw signature bytes proving possession of the key. */
  proof: Uint8Array;
};

/** `Init_account.initial_keyring`: `Pair name (Pair pk_bytes proof_bytes)`. */
export const initialKeyringMicheline = (
  entries: ProvenKeyringEntry[]
): MichelsonValue[] =>
  entries.map(({ name, publicKey, proof }) => ({
    prim: "Pair",
    args: [
      { string: name },
      {
        prim: "Pair",
        args: [
          { bytes: bytesToHex(encodePublicKeyBytes(publicKey)) },
          { bytes: bytesToHex(proof) },
        ],
      },
    ],
  }));

export type KeyringParameterEntry = {
  name: string;
  publicKey: string;
  /** Base58Check proof signature. */
  proof: string;
};

/** Keyring update parameter entry passed to `%add_key` or `%set_keys`. */
export const keyringParameterEntryMicheline = (
  entry: KeyringParameterEntry
): MichelsonValue => ({
  prim: "Pair",
  args: [
    { string: entry.name },
    {
      prim: "Pair",
      args: [{ string: entry.publicKey }, { string: entry.proof }],
    },
  ],
});

export const keyringSetKeysMicheline = (
  entries: KeyringParameterEntry[]
): MichelsonValue => {
  if (entries.length === 0) {
    throw new CustomError("A keyring must contain at least one key.");
  }
  if (entries.length > MAX_KEYRING_PROTOCOL_KEYS) {
    throw new CustomError(
      `A keyring can hold at most ${MAX_KEYRING_PROTOCOL_KEYS} keys.`
    );
  }
  return entries.map(keyringParameterEntryMicheline);
};

/** Parameter of the `%remove_key` admin entrypoint: a Michelson string name. */
export const keyringRemoveKeyParameterMicheline = (name: string): MichelsonValue => ({
  string: name,
});

export const keyringAuthenticatorHash = (keys: KeyringKey[]): Uint8Array =>
  encodeKeyringStorage(keys).authenticatorHash;

export const keyringCodeHashHex = bytesToHex(KEYRING_CODE_HASH_BYTES);
