import { getOffboardingRemovalDescription } from "./accountRemovalDescription";

describe("getOffboardingRemovalDescription", () => {
  it.each([
    [
      "mnemonic",
      "all",
      "Removing all your accounts will off-board you from Amami. Your accounts and the recovery phrase stored on this computer will be removed. Your contacts and settings will be kept. Make sure you have your recovery phrase saved.",
    ],
    [
      "mnemonic",
      "single",
      "Removing your last account will off-board you from Amami. Your account and the recovery phrase stored on this computer will be removed. Your contacts and settings will be kept. Make sure you have your recovery phrase saved.",
    ],
    [
      "secret_key",
      "all",
      "Removing all your accounts will off-board you from Amami. Your accounts and the secret keys stored on this computer will be removed. Your contacts and settings will be kept. Make sure you have your secret keys saved.",
    ],
    [
      "secret_key",
      "single",
      "Removing your last account will off-board you from Amami. Your account and the secret key stored on this computer will be removed. Your contacts and settings will be kept. Make sure you have your secret key saved.",
    ],
    [
      "ledger",
      "all",
      "Removing all your accounts will off-board you from Amami. Your accounts will be removed, but the private keys stay on your Ledger device. Your contacts and settings will be kept.",
    ],
    [
      "ledger",
      "single",
      "Removing your last account will off-board you from Amami. Your account will be removed, but the private key stays on your Ledger device. Your contacts and settings will be kept.",
    ],
  ] as const)("returns the %s/%s message", (type, scope, expected) => {
    expect(getOffboardingRemovalDescription(type, scope)).toBe(expected);
  });
});
