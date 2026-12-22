import { type Account, type ImplicitAccount } from "@amami/core";
import { type RawPkh } from "@amami/tezos";
import { useMemo } from "react";

import { usePendingTzaPkhSet } from "./pendingTza";
import { useAppSelector } from "./useAppSelector";
import { useImplicitAccounts } from "./useImplicitAccounts";

export const useHiddenAccounts = () => useAppSelector(s => s.accounts.hiddenAccounts);

export const useVisibleImplicitAccounts = (): ImplicitAccount[] => {
  const accounts = useImplicitAccounts();
  const hiddenAccounts = useHiddenAccounts();
  const pendingTzaPkhs = usePendingTzaPkhSet();

  return useMemo(
    () =>
      filterHiddenAccounts(
        // A tza can only be used as a sender once it is initialized here.
        accounts.filter(account => !pendingTzaPkhs.has(account.address.pkh)),
        hiddenAccounts
      ),
    [accounts, hiddenAccounts, pendingTzaPkhs]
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
