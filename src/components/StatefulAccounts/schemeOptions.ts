import { type AccountKeyScheme } from "@amami/pq-crypto";

/** Only post-quantum schemes can be added to a keyring. */
export const KEYRING_SCHEME_OPTIONS: Array<{
  label: string;
  value: AccountKeyScheme;
}> = [
  { label: "ML-DSA-44 (tz5)", value: "ml-dsa-44" },
  { label: "SLH-DSA-SHA2-128s (tz6)", value: "slh-dsa-sha2-128s" },
];
