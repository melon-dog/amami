import { blake2b } from "@noble/hashes/blake2.js";
import { concatBytes } from "@noble/hashes/utils.js";

import { getScheme } from "./registry";
import { type Bytes, type SchemeId } from "./types";

/**
 * Tezos signs the Blake2b-256 digest of `watermark || message` with the pure
 * FIPS 204 / FIPS 205 interface (empty context) for tz5 and tz6 keys, as Octez
 * does for ML-DSA-44 and SLH-DSA-SHA2-128s.
 */
export const tezosSigningDigest = (message: Bytes, watermark?: Bytes): Bytes =>
  blake2b(watermark ? concatBytes(watermark, message) : message, { dkLen: 32 });

export const signTezosMessage = (
  scheme: SchemeId,
  secretKey: Bytes,
  message: Bytes,
  watermark?: Bytes
): Bytes => getScheme(scheme).sign(tezosSigningDigest(message, watermark), secretKey);

export const verifyTezosMessage = (
  scheme: SchemeId,
  signature: Bytes,
  message: Bytes,
  publicKey: Bytes,
  watermark?: Bytes
): boolean =>
  getScheme(scheme).verify(
    signature,
    tezosSigningDigest(message, watermark),
    publicKey
  );
