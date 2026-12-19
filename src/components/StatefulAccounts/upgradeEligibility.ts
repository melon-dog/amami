import { type ImplicitAccount } from "@amami/core";
import {
  type Network,
  getSchemeFromPublicKey,
  isStandaloneImplicitAccountPkh,
} from "@amami/tezos";

/**
 * Accounts which the Vienna upgrader can make stateful in place: standalone
 * implicit `tz1`-`tz4` accounts backed by a local mnemonic or secret key.
 */
export const canUpgradeAccount = (
  account: ImplicitAccount,
  network: Network
): boolean => {
  if (!network.experimental || account.keyring) {
    return false;
  }
  if (account.type !== "mnemonic" && account.type !== "secret_key") {
    return false;
  }
  if (!isStandaloneImplicitAccountPkh(account.address.pkh)) {
    return false;
  }
  const scheme = getSchemeFromPublicKey(account.pk);
  return !!scheme && scheme !== "bls48";
};

export const getUpgradableAccounts = (
  accounts: ImplicitAccount[],
  network: Network
): ImplicitAccount[] =>
  accounts.filter(account => canUpgradeAccount(account, network));
