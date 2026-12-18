import { getScheme } from "./registry";
import { type Bytes, type KeyPair, type SchemeId } from "./types";

/** Vienna requires the rescue key to be an SLH-DSA-SHA2-128s (`tz6`) key. */
export const RESCUE_KEY_SCHEME: SchemeId = "slh-dsa-sha2-128s";

export type DeriveRescueKeyParams = {
  /** Seed bytes, at least 32 bytes long. */
  seed: Bytes;
};

/**
 * Generates the deterministic SLH-DSA-SHA2-128s key pair used as an account
 * rescue key, following Octez's seed derivation.
 */
export const deriveRescueKey = ({ seed }: DeriveRescueKeyParams): KeyPair =>
  getScheme(RESCUE_KEY_SCHEME).keygen(seed);
