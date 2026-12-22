import { type Account, type ImplicitAccount, isPendingTzaAccount } from "@amami/core";
import { type RawPkh } from "@amami/tezos";
import { useMemo } from "react";

import { useAppSelector } from "./useAppSelector";
import { useImplicitAccounts } from "./useImplicitAccounts";

export const useHiddenAccounts = () => useAppSelector(s => s.accounts.hiddenAccounts);

export const useVisibleImplicitAccounts = (): ImplicitAccount[] => {
  const accounts = useImplicitAccounts();
  const hiddenAccounts = useHiddenAccounts();

  return useMemo(
    () =>
      filterHiddenAccounts(
        accounts.filter(account => !isPendingTzaAccount(account)),
        hiddenAccounts
      ),
    [accounts, hiddenAccounts]
  );
};

export const useVisibleMultisigAccounts = () => {
  const multisigAccounts = useAppSelector(s => s.multisigs.items);
  const hiddenAccounts = useHiddenAccounts();

  return useMemo(
    () => filterHiddenAccounts(multisigAccounts, hiddenAccounts),
    [hiddenAccounts, multisigAccounts]
  );
};

export const useVisibleAccounts = (): Account[] => {
  const implicitAccounts = useVisibleImplicitAccounts();
  const multisigAccounts = useVisibleMultisigAccounts();

  return useMemo(
    () => [...implicitAccounts, ...multisigAccounts],
    [implicitAccounts, multisigAccounts]
  );
};

export const useVisibleAccountPkhs = (): RawPkh[] => {
  const visibleAccounts = useVisibleAccounts();

  return useMemo(
    () => visibleAccounts.map(account => account.address.pkh),
    [visibleAccounts]
  );
};

const filterHiddenAccounts = <T extends { address: { pkh: RawPkh } }>(
  accounts: T[],
  hiddenAccounts: RawPkh[]
): T[] => {
  if (hiddenAccounts.length === 0) {
    return accounts;
  }

  return accounts.filter(account => !hiddenAccounts.includes(account.address.pkh));
};
