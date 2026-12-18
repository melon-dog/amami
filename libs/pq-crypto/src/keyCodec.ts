import { blake2b } from "@noble/hashes/blake2.js";
import {
  CustomError,
  decodeBase58Check,
  decodeMultipartBase58Check,
  encodeBase58Check,
  encodeMultipartBase58Check,
} from "@amami/utils";
import { CODEC_UNSUPPORTED_SCHEME_ERROR, INVALID_LENGTH_ERROR } from "./errors";
import { type Bytes, type SchemeId } from "./types";

export const ML_DSA_44_PUBLIC_KEY_BYTES = 1312;
export const ML_DSA_44_SECRET_KEY_BYTES = 2560;
export const ML_DSA_44_PACKED_SECRET_KEY_BYTES = 3872;
export const ML_DSA_44_SIGNATURE_BYTES = 2420;

export const SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES = 32;
export const SLH_DSA_SHA2_128S_SECRET_KEY_BYTES = 64;
export const SLH_DSA_SHA2_128S_SIGNATURE_BYTES = 7856;

export type UnpackedSecretKey = {
  sk: Bytes;
  pk: Bytes;
};

const ML_DSA_44_PUBLIC_KEY_PREFIX = Uint8Array.of(0x0d, 0x07, 0xed, 0x43);
const ML_DSA_44_SECRET_KEY_PREFIX = Uint8Array.of(0x09, 0x39, 0x74, 0x39);
const ML_DSA_44_SIGNATURE_PREFIX = Uint8Array.of(0x01, 0x9c, 0x2d, 0xd2, 0x03);
const ML_DSA_44_PKH_PREFIX = Uint8Array.of(0x06, 0xa1, 0xa9);

const SLH_DSA_SHA2_128S_PUBLIC_KEY_PREFIX = Uint8Array.of(0x08, 0xcb, 0x23, 0x40);
const SLH_DSA_SHA2_128S_SECRET_KEY_PREFIX = Uint8Array.of(0x82, 0xa8, 0xed);
const SLH_DSA_SHA2_128S_SIGNATURE_PREFIX = Uint8Array.of(0x02, 0xef, 0x18, 0x4b, 0x89);
const SLH_DSA_SHA2_128S_PKH_PREFIX = Uint8Array.of(0x06, 0xa1, 0xab);

const unsupportedScheme = (scheme: string): never => {
  throw new CustomError(`${CODEC_UNSUPPORTED_SCHEME_ERROR} ${scheme}`);
};

const assertLength = (bytes: Bytes, expected: number, name: string) => {
  if (bytes.length !== expected) {
    throw new CustomError(
      `${INVALID_LENGTH_ERROR} ${name}: expected ${expected}, got ${bytes.length}.`
    );
  }
};

/**
 * Octez packs an ML-DSA-44 secret key as `secret_key(2560) || public_key(1312)`.
 * Taquito's `InMemorySigner` consumes and produces the same `mdsk` layout.
 */
export const packMldsa44SecretKey = (sk: Bytes, pk: Bytes): Bytes => {
  assertLength(sk, ML_DSA_44_SECRET_KEY_BYTES, "ML-DSA-44 secret key");
  assertLength(pk, ML_DSA_44_PUBLIC_KEY_BYTES, "ML-DSA-44 public key");
  const packed = new Uint8Array(ML_DSA_44_PACKED_SECRET_KEY_BYTES);
  packed.set(sk, 0);
  packed.set(pk, ML_DSA_44_SECRET_KEY_BYTES);
  return packed;
};

export const unpackMldsa44SecretKey = (packed: Bytes): UnpackedSecretKey => {
  assertLength(packed, ML_DSA_44_PACKED_SECRET_KEY_BYTES, "ML-DSA-44 packed secret key");
  return {
    sk: packed.slice(0, ML_DSA_44_SECRET_KEY_BYTES),
    pk: packed.slice(ML_DSA_44_SECRET_KEY_BYTES),
  };
};

const assertSlhDsaSecretKey = (keys: UnpackedSecretKey) => {
  assertLength(keys.sk, SLH_DSA_SHA2_128S_SECRET_KEY_BYTES, "SLH-DSA-SHA2-128s secret key");
  assertLength(keys.pk, SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES, "SLH-DSA-SHA2-128s public key");
  const embeddedPublicKey = keys.sk.slice(SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES);
  for (let index = 0; index < embeddedPublicKey.length; index++) {
    if (embeddedPublicKey[index] !== keys.pk[index]) {
      throw new CustomError(
        "Invalid SLH-DSA-SHA2-128s secret key: public key does not match the secret key."
      );
    }
  }
};

export const encodePublicKey = (scheme: SchemeId, bytes: Bytes): string => {
  switch (scheme) {
    case "ml-dsa-44":
      assertLength(bytes, ML_DSA_44_PUBLIC_KEY_BYTES, "ML-DSA-44 public key");
      return encodeBase58Check(ML_DSA_44_PUBLIC_KEY_PREFIX, bytes);
    case "slh-dsa-sha2-128s":
      assertLength(bytes, SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES, "SLH-DSA-SHA2-128s public key");
      return encodeBase58Check(SLH_DSA_SHA2_128S_PUBLIC_KEY_PREFIX, bytes);
    default:
      return unsupportedScheme(scheme);
  }
};

export const decodePublicKey = (scheme: SchemeId, value: string): Bytes => {
  switch (scheme) {
    case "ml-dsa-44": {
      const bytes = decodeBase58Check(ML_DSA_44_PUBLIC_KEY_PREFIX, value);
      assertLength(bytes, ML_DSA_44_PUBLIC_KEY_BYTES, "ML-DSA-44 public key");
      return bytes;
    }
    case "slh-dsa-sha2-128s": {
      const bytes = decodeBase58Check(SLH_DSA_SHA2_128S_PUBLIC_KEY_PREFIX, value);
      assertLength(bytes, SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES, "SLH-DSA-SHA2-128s public key");
      return bytes;
    }
    default:
      return unsupportedScheme(scheme);
  }
};

export const encodeSecretKey = (scheme: SchemeId, keys: UnpackedSecretKey): string => {
  switch (scheme) {
    case "ml-dsa-44":
      return encodeBase58Check(
        ML_DSA_44_SECRET_KEY_PREFIX,
        packMldsa44SecretKey(keys.sk, keys.pk)
      );
    case "slh-dsa-sha2-128s":
      assertSlhDsaSecretKey(keys);
      return encodeBase58Check(SLH_DSA_SHA2_128S_SECRET_KEY_PREFIX, keys.sk);
    default:
      return unsupportedScheme(scheme);
  }
};

export const decodeSecretKey = (scheme: SchemeId, value: string): UnpackedSecretKey => {
  switch (scheme) {
    case "ml-dsa-44": {
      const packed = decodeBase58Check(ML_DSA_44_SECRET_KEY_PREFIX, value);
      return unpackMldsa44SecretKey(packed);
    }
    case "slh-dsa-sha2-128s": {
      const sk = decodeBase58Check(SLH_DSA_SHA2_128S_SECRET_KEY_PREFIX, value);
      assertLength(sk, SLH_DSA_SHA2_128S_SECRET_KEY_BYTES, "SLH-DSA-SHA2-128s secret key");
      return {
        sk,
        pk: sk.slice(SLH_DSA_SHA2_128S_SECRET_KEY_BYTES - SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES),
      };
    }
    default:
      return unsupportedScheme(scheme);
  }
};

export const encodeSignature = (scheme: SchemeId, bytes: Bytes): string => {
  switch (scheme) {
    case "ml-dsa-44":
      assertLength(bytes, ML_DSA_44_SIGNATURE_BYTES, "ML-DSA-44 signature");
      return encodeBase58Check(ML_DSA_44_SIGNATURE_PREFIX, bytes);
    case "slh-dsa-sha2-128s":
      assertLength(bytes, SLH_DSA_SHA2_128S_SIGNATURE_BYTES, "SLH-DSA-SHA2-128s signature");
      return encodeMultipartBase58Check(SLH_DSA_SHA2_128S_SIGNATURE_PREFIX, bytes);
    default:
      return unsupportedScheme(scheme);
  }
};

export const decodeSignature = (scheme: SchemeId, value: string): Bytes => {
  switch (scheme) {
    case "ml-dsa-44": {
      const bytes = decodeBase58Check(ML_DSA_44_SIGNATURE_PREFIX, value);
      assertLength(bytes, ML_DSA_44_SIGNATURE_BYTES, "ML-DSA-44 signature");
      return bytes;
    }
    case "slh-dsa-sha2-128s": {
      const bytes = decodeMultipartBase58Check(
        SLH_DSA_SHA2_128S_SIGNATURE_PREFIX,
        value,
        SLH_DSA_SHA2_128S_SIGNATURE_BYTES
      );
      assertLength(bytes, SLH_DSA_SHA2_128S_SIGNATURE_BYTES, "SLH-DSA-SHA2-128s signature");
      return bytes;
    }
    default:
      return unsupportedScheme(scheme);
  }
};

/**
 * Tezos key hashes: `tz5` for ML-DSA-44, `tz6` for SLH-DSA-SHA2-128s, both
 * `Blake2B-20(publicKey)` with their prefix (not a truncated Blake2b-256).
 */
export const pkhFromPublicKey = (scheme: SchemeId, publicKey: string): string => {
  const bytes = decodePublicKey(scheme, publicKey);
  const hash = blake2b(bytes, { dkLen: 20 });
  switch (scheme) {
    case "ml-dsa-44":
      return encodeBase58Check(ML_DSA_44_PKH_PREFIX, hash);
    case "slh-dsa-sha2-128s":
      return encodeBase58Check(SLH_DSA_SHA2_128S_PKH_PREFIX, hash);
    default:
      return unsupportedScheme(scheme);
  }
};
