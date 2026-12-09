import { socialProviderLabel } from "@amami/social-auth";
import { type Account, type MnemonicAccount } from "./Account";

const SEED_FINGERPRINT_DISPLAY_LENGTH = 8;

/**
 * Shortens a seed fingerprint for display purposes only.
 *
 * The full fingerprint is the identifier stored in the state, so never use the
 * shortened value as a key or to group accounts.
 */
export const shortSeedFingerprint = (seedFingerPrint: string) =>
  seedFingerPrint.slice(0, SEED_FINGERPRINT_DISPLAY_LENGTH);

const mnemonicGroupLabel = (
  account: MnemonicAccount,
  formatFingerprint: (seedFingerPrint: string) => string
) => {
  const seedFingerPrint = formatFingerprint(account.seedFingerPrint);

  return account.socialProvider
    ? `${socialProviderLabel(account.socialProvider)} Seedphrase ${seedFingerPrint}`
    : `Seedphrase ${seedFingerPrint}`;
};

export const getAccountGroupLabel = (account: Account) => {
  switch (account.type) {
    case "mnemonic":
      return mnemonicGroupLabel(account, seedFingerPrint => seedFingerPrint);
    case "social":
      return "Social accounts";
    case "ledger":
      return "Ledger accounts";
    case "secret_key":
      return "Secret key accounts";
    case "multisig":
      return "Multisig accounts";
  }
};

/**
 * Same as {@link getAccountGroupLabel}, but with a shortened fingerprint for
 * the UI. Use it only for rendering, never as a key.
 */
export const getAccountGroupDisplayLabel = (account: Account) =>
  account.type === "mnemonic"
    ? mnemonicGroupLabel(account, shortSeedFingerprint)
    : getAccountGroupLabel(account);
