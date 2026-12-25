import {
  type AccountKeyScheme,
  decodeSecretKey,
  encodePublicKey,
} from "@amami/pq-crypto";
import { CustomError, errorMessage } from "@amami/utils";

export type RescueKeyMaterial = {
  name: string;
  scheme: AccountKeyScheme;
  publicKey: string;
  secretKey: string;
};

const RESCUE_SCHEME = "slh-dsa-sha2-128s" as const;

/** Parses a pasted SLH-DSA rescue secret key and derives its public key. */
export const parseRescueSecretKey = (value: string): RescueKeyMaterial => {
  const secretKey = value.trim();
  if (!secretKey.startsWith("SLsk")) {
    throw new CustomError(
      "The rescue key must be an SLH-DSA-SHA2-128s secret key (SLsk…)."
    );
  }
  try {
    const { pk } = decodeSecretKey(RESCUE_SCHEME, secretKey);
    return {
      name: "rescue_key",
      scheme: RESCUE_SCHEME,
      publicKey: encodePublicKey(RESCUE_SCHEME, pk),
      secretKey,
    };
  } catch (error) {
    throw new CustomError(`Invalid rescue key: ${errorMessage(error)}`);
  }
};
