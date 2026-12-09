import {
  getAccountGroupDisplayLabel,
  getAccountGroupLabel,
  shortSeedFingerprint,
} from "./getAccountGroupLabel";
import { mockMnemonicAccount } from "./testUtils";

const fullFingerprint = "1234567890abcdef";

describe("account group labels", () => {
  it("keeps the full fingerprint in the identity label", () => {
    const account = mockMnemonicAccount(0, { seedFingerPrint: fullFingerprint });

    expect(getAccountGroupLabel(account)).toBe(`Seedphrase ${fullFingerprint}`);
  });

  it("shortens the fingerprint in the display label", () => {
    const account = mockMnemonicAccount(0, { seedFingerPrint: fullFingerprint });

    expect(getAccountGroupDisplayLabel(account)).toBe("Seedphrase 12345678");
  });

  it("keeps the social provider in the display label", () => {
    const account = mockMnemonicAccount(0, {
      seedFingerPrint: fullFingerprint,
      socialProvider: "google",
      socialId: "google-id",
    });

    expect(getAccountGroupDisplayLabel(account)).toBe("Google Seedphrase 12345678");
  });

  it("shortens fingerprints to eight characters", () => {
    expect(shortSeedFingerprint(fullFingerprint)).toBe("12345678");
    expect(shortSeedFingerprint("5fd091e1")).toBe("5fd091e1");
  });
});
