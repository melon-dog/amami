import { wordlists } from "bip39";

const SOCIAL_PASSPHRASE_WORDS = 10;

/**
 * Generates a human-writable social passphrase.
 *
 * Eight words from the BIP39 English wordlist provide 88 bits of entropy. The
 * value is used as the secret input of the social KDF and must be shown to the
 * user only once so they can write it down.
 */
export const generateSocialPassphrase = (): string => {
  const words = wordlists.english;
  const indexes = crypto.getRandomValues(new Uint32Array(SOCIAL_PASSPHRASE_WORDS));

  // 2^32 is divisible by the wordlist size, so the modulo is unbiased.
  return Array.from(indexes, index => words[index % words.length]).join(" ");
};
