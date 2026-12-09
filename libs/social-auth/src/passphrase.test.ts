import { wordlists } from "bip39";

import {
  SOCIAL_PASSPHRASE_WORD_COUNT,
  generateSocialPassphrase,
  normalizeSocialPassphrase,
} from "./passphrase";

describe("generateSocialPassphrase", () => {
  it("generates ten words from the BIP39 English wordlist", () => {
    const words = generateSocialPassphrase().split(" ");

    expect(words).toHaveLength(SOCIAL_PASSPHRASE_WORD_COUNT);
    words.forEach(word => expect(wordlists.english).toContain(word));
  });

  it("generates different passphrases", () => {
    expect(generateSocialPassphrase()).not.toEqual(generateSocialPassphrase());
  });
});

describe("social passphrase helpers", () => {
  it("normalizes extra whitespace", () => {
    expect(normalizeSocialPassphrase("  one   two\nthree  ")).toBe("one two three");
  });
});
