import { wordlists } from "bip39";

const SOCIAL_PASSPHRASE_WORDS = 10;

export const SOCIAL_PASSPHRASE_WORD_COUNT = SOCIAL_PASSPHRASE_WORDS;

/**
 * Normalizes a social passphrase typed by the user.
 *
 * The generated passphrase uses single spaces between words, so extra spaces
 * and newlines are collapsed before deriving the wallet.
 */
export const normalizeSocialPassphrase = (passphrase: string) =>
  passphrase.trim().split(/\s+/).filter(Boolean).join(" ");

/**
 * Checks that the value contains the expected number of words.
 *
 * This is only a shape check. A wrong but well-formed passphrase derives a
 * different wallet, which the UI cannot detect without an expected address.
 */
export const isValidSocialPassphrase = (passphrase: string) => {
  const normalized = normalizeSocialPassphrase(passphrase);
  return normalized.length > 0 && normalized.split(" ").length === SOCIAL_PASSPHRASE_WORD_COUNT;
};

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
