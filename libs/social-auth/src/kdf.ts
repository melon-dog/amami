import { buf2hex } from "@taquito/utils";
import { entropyToMnemonic } from "bip39";

import { type SocialProviderId } from "./types";

const KDF_ITERATIONS = 600_000;
const KDF_HASH = "SHA-256";
const KDF_SALT_PREFIX = "amami-social-v1";
const SEED_BYTES = 32;

const sha256 = async (value: string) =>
  new Uint8Array(await crypto.subtle.digest(KDF_HASH, new TextEncoder().encode(value)));

/**
 * Derives the deterministic social wallet mnemonic from the provider identity
 * and the user's social passphrase.
 *
 * The social passphrase is the secret: the provider `userId` is public and
 * must never be enough, on its own, to derive the wallet.
 */
export const deriveSocialMnemonic = async ({
  provider,
  userId,
  passphrase,
}: {
  provider: SocialProviderId;
  userId: string;
  passphrase: string;
}): Promise<string> => {
  const salt = await sha256(`${KDF_SALT_PREFIX}:${provider}:${userId}`);
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: KDF_ITERATIONS,
      hash: KDF_HASH,
    },
    baseKey,
    SEED_BYTES * 8
  );

  return entropyToMnemonic(buf2hex(new Uint8Array(bits)));
};
