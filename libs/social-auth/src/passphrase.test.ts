import { wordlists } from "bip39";

import { generateSocialPassphrase } from "./passphrase";

describe("generateSocialPassphrase", () => {
  it("generates ten words from the BIP39 English wordlist", () => {
    const words = generateSocialPassphrase().split(" ");

    expect(words).toHaveLength(10);
    words.forEach(word => expect(wordlists.english).toContain(word));
  });

  it("generates different passphrases", () => {
    expect(generateSocialPassphrase()).not.toEqual(generateSocialPassphrase());
  });
});
