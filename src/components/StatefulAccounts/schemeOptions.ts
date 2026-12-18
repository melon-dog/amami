import { type AccountKeyScheme } from "@amami/pq-crypto";

export const KEYRING_SCHEME_OPTIONS: Array<{
  label: string;
  value: AccountKeyScheme;
  recommended?: boolean;
}> = [
  { label: "Ed25519 (tz1)", value: "ed25519" },
  { label: "Secp256k1 (tz2)", value: "secp256k1" },
  { label: "P-256 (tz3)", value: "p256" },
  { label: "BLS12-381 (tz4)", value: "bls" },
  { label: "ML-DSA-44 (tz5)", value: "ml-dsa-44", recommended: true },
  { label: "SLH-DSA-SHA2-128s (tz6)", value: "slh-dsa-sha2-128s", recommended: true },
];
