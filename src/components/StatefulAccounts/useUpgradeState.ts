import { type Account } from "@amami/core";
import { usePendingKeyringSecretNames, useSelectedNetwork } from "@amami/state";

import { canUpgradeAccount, hasInsecureSigningKey } from "./upgradeEligibility";

export type UpgradeState = "available" | "submitted" | "rotate";

/**
 * Upgrade work of an account: a rescue key staged and waiting for inclusion,
 * a stateful account whose default key is still classic, or a classic account
 * which can be upgraded.
 */
export const useUpgradeState = (
  account: Account,
  isKeyringCheckPending = false
): UpgradeState | undefined => {
  const network = useSelectedNetwork();
  const pendingKeyNames = usePendingKeyringSecretNames(account.address.pkh);
  if (pendingKeyNames.includes("rescue_key")) {
    return "submitted";
  }
  if (
    isKeyringCheckPending ||
    account.type === "multisig" ||
    !hasInsecureSigningKey(account)
  ) {
    return undefined;
  }
  if (!canUpgradeAccount(account, network)) {
    return undefined;
  }
  return account.keyring ? "rotate" : "available";
};
