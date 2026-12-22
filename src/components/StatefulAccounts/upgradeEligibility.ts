import { type ImplicitAccount } from "@amami/core";
import {
  type Network,
  getSchemeFromPublicKey,
  isStandaloneImplicitAccountPkh,
  isValidTzaPkh,
} from "@amami/tezos";

/** Schemes which resist quantum attacks. */
const isPostQuantumScheme = (scheme: string | undefined): boolean =>
  scheme === "ml-dsa-44" || scheme === "slh-dsa-sha2-128s";

/**
 * Whether the account signs with a scheme which is not post-quantum. Stateful
 * accounts use their keyring default; plain accounts use their address key.
 */
export const hasInsecureSigningKey = (account: ImplicitAccount): boolean => {
  if (account.keyring) {
    const defaultKey = account.keyring.keys.find(
      key => key.name === "default"
    );
    return defaultKey !== undefined && !isPostQuantumScheme(defaultKey.scheme);
  }

  // A tza without keyring metadata is pending initialization, not a classic
  // account: its signing scheme is post-quantum by construction.
  if (isValidTzaPkh(account.address.pkh)) {
    return false;
  }

  return !isPostQuantumScheme(getSchemeFromPublicKey(account.pk));
};

/**
 * Accounts which can be upgraded: standalone implicit `tz1`-`tz4` accounts
 * backed by a local mnemonic or secret key. Already stateful accounts stay
 * eligible while their default signing key is not post-quantum, because only
 * the final rotation is left.
 */
export const canUpgradeAccount = (
  account: ImplicitAccount,
  network: Network
): boolean => {
  if (!network.experimental) {
    return false;
  }
  if (account.type !== "mnemonic" && account.type !== "secret_key") {
    return false;
  }
  if (!isStandaloneImplicitAccountPkh(account.address.pkh)) {
    return false;
  }
  const scheme = getSchemeFromPublicKey(account.pk);
  if (!scheme || scheme === "bls48") {
    return false;
  }
  if (account.keyring) {
    return hasInsecureSigningKey(account);
  }

  return true;
};

export const getUpgradableAccounts = (
  accounts: ImplicitAccount[],
  network: Network
): ImplicitAccount[] =>
  accounts.filter(account => canUpgradeAccount(account, network));
