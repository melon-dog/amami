import { wordlists } from "bip39";

import { generateSocialPassphrase } from "./passphrase";

describe("generateSocialPassphrase", () => {
  it("generates eight words from the BIP39 English wordlist", () => {
    const words = generateSocialPassphrase().split(" ");

    expect(words).toHaveLength(8);
    words.forEach(word => expect(wordlists.english).toContain(word));
  });

  it("generates different passphrases", () => {
    expect(generateSocialPassphrase()).not.toEqual(generateSocialPassphrase());
  });
});
