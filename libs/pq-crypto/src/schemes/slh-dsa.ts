import { blake2b } from "@noble/hashes/blake2.js";
import { concatBytes } from "@noble/hashes/utils.js";
import { slh_dsa_sha2_128s } from "@noble/post-quantum/slh-dsa.js";
import { CustomError } from "@amami/utils";

import { INVALID_SLH_DSA_SEED_ERROR } from "../errors";
import {
  type Bytes,
  type SchemeLengths,
  type SignatureScheme,
} from "../types";
import { nobleSchemeLengths, safeNobleVerify } from "./noble-scheme";

const SLH_DSA_SHA2_128S = "slh-dsa-sha2-128s" as const;
export const SLH_DSA_SHA2_128S_SEED_BYTES = 32;
const SEED_N_BYTES = 16;
const OCTEZ_KEYGEN_DOMAIN = "tezos-slhdsa-keygen";

/**
 * Octez derives the three FIPS 205 seeds (SK.seed, SK.prf, PK.seed) from a seed
 * of at least 32 bytes:
 * Blake2b-256("tezos-slhdsa-keygen" || byte(i) || seed)[0..n] for i = 0, 1, 2.
 */
const deriveOctezSlhDsaSeeds = (seed: Bytes): Bytes => {
  if (seed.length < SLH_DSA_SHA2_128S_SEED_BYTES) {
    throw new CustomError(INVALID_SLH_DSA_SEED_ERROR);
  }
  const domain = new TextEncoder().encode(OCTEZ_KEYGEN_DOMAIN);
  const derive = (index: number): Bytes =>
    blake2b(concatBytes(domain, Uint8Array.of(index), seed), { dkLen: 32 }).slice(
      0,
      SEED_N_BYTES
    );
  return concatBytes(derive(0), derive(1), derive(2));
};

const { seed: _nobleSeed, ...lengths } = nobleSchemeLengths(
  SLH_DSA_SHA2_128S,
  slh_dsa_sha2_128s
);

export const slhDsaSha2_128sScheme: SignatureScheme = {
  id: SLH_DSA_SHA2_128S,
  family: "hash",
  stateful: false,
  lengths: {
    ...lengths,
    seed: SLH_DSA_SHA2_128S_SEED_BYTES,
  } satisfies SchemeLengths,
  keygen: seed => {
    const { publicKey, secretKey } = slh_dsa_sha2_128s.keygen(
      deriveOctezSlhDsaSeeds(seed)
    );
    return { scheme: SLH_DSA_SHA2_128S, publicKey, secretKey };
  },
  sign: (msg, secretKey) => slh_dsa_sha2_128s.sign(msg, secretKey),
  verify: (signature, msg, publicKey) =>
    safeNobleVerify(slh_dsa_sha2_128s, signature, msg, publicKey),
};
