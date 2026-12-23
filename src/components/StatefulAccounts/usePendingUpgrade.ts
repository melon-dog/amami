import { type Account } from "@amami/core";
import { usePendingKeyringSecretNames } from "@amami/state";

import { hasInsecureSigningKey } from "./upgradeEligibility";

export type PendingUpgradeStatus = "submitted" | "rotate";

/**
 * Upgrade work left for an account: a rescue key staged and waiting for
 * inclusion, or an upgraded account whose default key is still classic.
 */
export const usePendingUpgrade = (
  account: Account
): PendingUpgradeStatus | undefined => {
  const pendingKeyNames = usePendingKeyringSecretNames(account.address.pkh);
  if (pendingKeyNames.includes("rescue_key")) {
    return "submitted";
  }
  if (account.type === "multisig" || !account.keyring) {
    return undefined;
  }
  return hasInsecureSigningKey(account) ? "rotate" : undefined;
};
