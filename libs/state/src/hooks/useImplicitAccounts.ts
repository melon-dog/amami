import { type ImplicitAccount } from "@amami/core";
import { useMemo } from "react";

import { useAppSelector } from "./useAppSelector";
import { type ScopedKeyring } from "../slices/accounts/State";

/**
 * Keyring state is chain/network state: only expose the scoped keyring on the
 * selected network. Any embedded legacy fields are ignored.
 */
const withScopedKeyring = (
  account: ImplicitAccount,
  scoped: ScopedKeyring | undefined
): ImplicitAccount => {
  const {
    keyring: _legacyKeyring,
    keyringSalt: _legacyKeyringSalt,
    ...rest
  } = account as ImplicitAccount & {
    keyring?: ImplicitAccount["keyring"];
    keyringSalt?: string;
  };
  if (!scoped) {
    return rest as ImplicitAccount;
  }
  return {
    ...rest,
    keyring: scoped.keyring,
    keyringSalt: scoped.keyringSalt,
  } as ImplicitAccount;
};

export const useImplicitAccounts = (): ImplicitAccount[] => {
  const accounts = useAppSelector(state => state.accounts.items);
  const keyrings = useAppSelector(state => state.accounts.keyrings);
  const networkName = useAppSelector(state => state.networks.current.name);

  return useMemo(
    () =>
      accounts.map(account =>
        withScopedKeyring(account, keyrings[networkName]?.[account.address.pkh])
      ),
    [accounts, keyrings, networkName]
  );
};
