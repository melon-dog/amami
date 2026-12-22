import { mockMnemonicAccount, mockSecretKeyAccount } from "@amami/core";
import { MAINNET, VIENNANET } from "@amami/tezos";

import { canUpgradeAccount, hasInsecureSigningKey } from "./upgradeEligibility";

const keyring = (scheme: "ed25519" | "ml-dsa-44") => ({
  keys: [{ name: "default", scheme, publicKey: "pk1" }],
});

describe("hasInsecureSigningKey", () => {
  it("uses the address key when there is no keyring", () => {
    expect(hasInsecureSigningKey(mockMnemonicAccount(0))).toBe(true);
  });

  it("reads the keyring default when there is one", () => {
    expect(
      hasInsecureSigningKey({
        ...mockSecretKeyAccount(0),
        keyring: keyring("ed25519"),
      })
    ).toBe(true);
    expect(
      hasInsecureSigningKey({
        ...mockSecretKeyAccount(0),
        keyring: keyring("ml-dsa-44"),
      })
    ).toBe(false);
  });
});

describe("canUpgradeAccount", () => {
  it("accepts a stateful account whose default key is classic", () => {
    expect(
      canUpgradeAccount(
        { ...mockSecretKeyAccount(0), keyring: keyring("ed25519") },
        VIENNANET
      )
    ).toBe(true);
  });

  it("rejects a stateful account whose default key is post-quantum", () => {
    expect(
      canUpgradeAccount(
        { ...mockSecretKeyAccount(0), keyring: keyring("ml-dsa-44") },
        VIENNANET
      )
    ).toBe(false);
  });

  it("rejects accounts on non experimental networks", () => {
    expect(canUpgradeAccount(mockSecretKeyAccount(0), MAINNET)).toBe(false);
  });
});
