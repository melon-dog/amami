import {
  ML_DSA_44_SIGNATURE_BYTES,
  SLH_DSA_SHA2_128S_SIGNATURE_BYTES,
} from "@amami/pq-crypto";

import { type ImplicitPkhScheme } from "./Address";

/**
 * Taquito's estimator assumes the 64-byte Ed25519 stub signature for schemes
 * without special handling.
 */
export const TAQUITO_STUB_SIGNATURE_BYTES = 64;

/**
 * Protocol operation signatures are tagged with `ff` + scheme byte:
 * `ff04` for ML-DSA-44 (2420 bytes) and `ff05` for SLH-DSA-SHA2-128s (7856 bytes).
 */
export const ML_DSA_44_WIRE_SIGNATURE_BYTES = 2 + ML_DSA_44_SIGNATURE_BYTES;
export const SLH_DSA_SHA2_128S_WIRE_SIGNATURE_BYTES = 2 + SLH_DSA_SHA2_128S_SIGNATURE_BYTES;

export const DEFAULT_FEE_PER_BYTE_MUTEZ = 1;

/**
 * Bytes per operation signature that Taquito 25.2 does not include in its
 * estimate. Taquito already accounts for tz5 (`ff04 || 2420`), but falls back
 * to 64 bytes for tz6, undercounting SLH-DSA-SHA2-128s signatures by 7794
 * bytes.
 */
export const taquitoUnaccountedSignatureBytes = (scheme: ImplicitPkhScheme): number => {
  switch (scheme) {
    case "slh-dsa-sha2-128s":
      return SLH_DSA_SHA2_128S_WIRE_SIGNATURE_BYTES - TAQUITO_STUB_SIGNATURE_BYTES;
    case "ml-dsa-44":
    case "ed25519":
    case "secp256k1":
    case "p256":
    case "bls":
    case "bls48":
      return 0;
  }
};

/**
 * Reads `minimal_nanotez_per_byte` from `mempool/filter` ([numerator, denominator],
 * in nanotez) and converts it to mutez per byte. Falls back to 1 mutez/byte.
 */
export const parseFeePerByteMutez = (minimalNanotezPerByte: unknown): number => {
  if (!Array.isArray(minimalNanotezPerByte) || minimalNanotezPerByte.length < 2) {
    return DEFAULT_FEE_PER_BYTE_MUTEZ;
  }
  const numerator = Number(minimalNanotezPerByte[0]);
  const denominator = Number(minimalNanotezPerByte[1]);
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return DEFAULT_FEE_PER_BYTE_MUTEZ;
  }
  const feePerByteMutez = numerator / denominator / 1000;
  return Number.isFinite(feePerByteMutez) && feePerByteMutez > 0
    ? feePerByteMutez
    : DEFAULT_FEE_PER_BYTE_MUTEZ;
};
