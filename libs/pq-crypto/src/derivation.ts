import { concatBytes } from "@noble/hashes/utils.js";
import { shake256 } from "@noble/hashes/sha3.js";
import { CustomError } from "@amami/utils";

import { getScheme } from "./registry";
import { type Bytes, type SchemeId } from "./types";

/**
 * Provisional derivation domain. Octez does not standardize a wallet-seed to
 * account-key derivation; this isolates `seed -> key seed` in one place.
 */
export const PQ_DERIVATION_DOMAIN = "amami/pq/v1";

const DOMAIN_SEPARATOR = new Uint8Array([0]);

export type DeriveKeySeedParams = {
  seed: Bytes;
  scheme: SchemeId;
  accountIndex?: number;
  keyIndex?: number;
};

export const deriveKeySeed = ({
  seed,
  scheme,
  accountIndex = 0,
  keyIndex = 0,
}: DeriveKeySeedParams): Bytes => {
  if (seed.length === 0) {
    throw new CustomError("Cannot derive a post-quantum key from an empty seed.");
  }
  const { lengths } = getScheme(scheme);
  const label = `${PQ_DERIVATION_DOMAIN}/${scheme}/${accountIndex}/${keyIndex}`;
  const input = concatBytes(new TextEncoder().encode(label), DOMAIN_SEPARATOR, seed);

  return shake256(input, { dkLen: lengths.seed });
};
