import {
  type AccountKeyScheme,
  type SchemeId,
  decodeSecretKey,
  encodePublicKey,
} from "@amami/pq-crypto";
import {
  type KeyringSecretEntry,
  getPublicKeyPairFromSk,
  getSchemeFromPublicKey,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const isPqScheme = (
  scheme: AccountKeyScheme
): scheme is SchemeId =>
  scheme === "ml-dsa-44" || scheme === "slh-dsa-sha2-128s";

/** Parses a private key for the scheme and derives its public key. */
export const parseSigningKey = async (
  scheme: AccountKeyScheme,
  value: string
): Promise<KeyringSecretEntry> => {
  const secretKey = value.trim();
  if (secretKey === "") {
    throw new CustomError("Private key is required.");
  }
  try {
    if (isPqScheme(scheme)) {
      const { pk } = decodeSecretKey(scheme, secretKey);
      return {
        name: scheme,
        scheme,
        publicKey: encodePublicKey(scheme, pk),
        secretKey,
      };
    }
    const { pk } = await getPublicKeyPairFromSk(secretKey);
    if (getSchemeFromPublicKey(pk) !== scheme) {
      throw new CustomError(`This key does not match the ${scheme} scheme.`);
    }
    return { name: scheme, scheme, publicKey: pk, secretKey };
  } catch (error) {
    throw new CustomError(`Invalid ${scheme} key: ${messageOf(error)}`);
  }
};
