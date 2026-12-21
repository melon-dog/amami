import { concatBytes } from "@noble/hashes/utils.js";
import { ml_dsa44 } from "@noble/post-quantum/ml-dsa.js";
import { slh_dsa_sha2_128s } from "@noble/post-quantum/slh-dsa.js";
import { CustomError } from "@amami/utils";

import { SLH_DSA_SHA2_128S_SEED_BYTES } from "./schemes/slh-dsa";

/** `ML-DSA.KeyGen_internal(ξ)`, FIPS 204 Algorithm 6. */
export const mlDsa44KeygenFromSeed = (
  seed: Uint8Array
): { publicKey: Uint8Array; secretKey: Uint8Array } => {
  const { publicKey, secretKey } = ml_dsa44.keygen(seed);
  return { publicKey, secretKey };
};

/**
 * `slh_keygen_internal(SK.seed, SK.prf, PK.seed)`, FIPS 205 Algorithm 18.
 * Distinct from the Octez-style derivation from a single seed.
 */
export const slhDsaKeygenFromInputs = (
  skSeed: Uint8Array,
  skPrf: Uint8Array,
  pkSeed: Uint8Array
): { publicKey: Uint8Array; secretKey: Uint8Array } => {
  const n = SLH_DSA_SHA2_128S_SEED_BYTES / 2;
  if (
    skSeed.length !== n ||
    skPrf.length !== n ||
    pkSeed.length !== n
  ) {
    throw new CustomError(`SLH-DSA-SHA2-128s inputs must be ${n} bytes each.`);
  }
  const { publicKey, secretKey } = slh_dsa_sha2_128s.keygen(
    concatBytes(skSeed, skPrf, pkSeed)
  );
  return { publicKey, secretKey };
};
