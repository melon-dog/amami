import {
  mnemonic1,
  mnemonic12,
  shiftedChecksumMnemonic,
  shiftedChecksumSecretKey,
} from "@amami/test-utils";

import { getPublicKeyPairFromSk } from "./helpers";
import { detectRecoveryPhraseFormat } from "./recoveryPhraseFormat";

describe("detectRecoveryPhraseFormat", () => {
  it("detects a shifted-checksum phrase and returns its secret key", () => {
    expect(detectRecoveryPhraseFormat(shiftedChecksumMnemonic)).toEqual({
      format: "shifted-checksum",
      secretKey: shiftedChecksumSecretKey,
    });
  });

  it("derives the expected tz2 account from the detected phrase", async () => {
    const detected = detectRecoveryPhraseFormat(shiftedChecksumMnemonic);
    if (!detected) {
      throw new Error("Expected the phrase to be detected");
    }

    await expect(getPublicKeyPairFromSk(detected.secretKey)).resolves.toEqual({
      pk: "sppk7cFUHS8Awn5EMtC2ymhbuAXfY26397kErEmnjGcbD7mZZm1Cae7",
      pkh: "tz2XP1sHKe9YjpfQTt7oWcMgyxN8RkMURnHE",
    });
  });

  it.each([
    ["a standard mnemonic", mnemonic1],
    ["a shorter mnemonic", mnemonic12],
    ["an invalid phrase", "test ".repeat(24).trim()],
  ])("returns null for %s", (_, mnemonic) => {
    expect(detectRecoveryPhraseFormat(mnemonic)).toBeNull();
  });
});
