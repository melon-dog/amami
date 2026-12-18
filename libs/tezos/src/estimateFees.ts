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
export const DEFAULT_FEE_PER_GAS_MUTEZ = 0.1;
export const DEFAULT_MINIMAL_FEE_MUTEZ = 100;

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
const parseMempoolRatioMutez = (ratio: unknown, fallback: number): number => {
  if (!Array.isArray(ratio) || ratio.length < 2) {
    return fallback;
  }
  const numerator = Number(ratio[0]);
  const denominator = Number(ratio[1]);
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return fallback;
  }
  const value = numerator / denominator / 1000;
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const parseFeePerByteMutez = (minimalNanotezPerByte: unknown): number =>
  parseMempoolRatioMutez(minimalNanotezPerByte, DEFAULT_FEE_PER_BYTE_MUTEZ);

export const parseFeePerGasMutez = (minimalNanotezPerGasUnit: unknown): number =>
  parseMempoolRatioMutez(minimalNanotezPerGasUnit, DEFAULT_FEE_PER_GAS_MUTEZ);

export const parseMinimalFeeMutez = (minimalFees: unknown): number => {
  const minimalFee = Number(minimalFees);
  return Number.isFinite(minimalFee) && minimalFee > 0
    ? minimalFee
    : DEFAULT_MINIMAL_FEE_MUTEZ;
};
