import { type Account } from "@amami/core";
import {
  useAccountBalance,
  useIsAssetsInitialized,
  usePendingTzaPkhSet,
  useSelectedNetwork,
  useShowDollarAmounts,
  useTezToDollar,
} from "@amami/state";
import { mutezToTez } from "@amami/tezos";

import { useEffect, useMemo } from "react";

import { useTzaBalance } from "../StatefulAccounts/useTzaBalance";
import {
  readCachedAccountAmounts,
  writeCachedAccountAmounts,
} from "../../utils/cached-account-amounts";

export const useAccountDrawerBalance = (account: Account) => {
  const isPending = usePendingTzaPkhSet().has(account.address.pkh);
  const pkh = account.address.pkh;
  const balance = useAccountBalance(pkh);
  const isInitialized = useIsAssetsInitialized();
  const network = useSelectedNetwork();
  const pendingBalance = useTzaBalance(isPending ? pkh : undefined, network);
  const tezToDollar = useTezToDollar();
  const showDollarAmounts = useShowDollarAmounts();
  const cached = useMemo(
    () => readCachedAccountAmounts(network.name, pkh),
    [network.name, pkh]
  );

  // While the assets load, show the last known balance; once loaded, an
  // unrevealed or empty account shows 0 instead of hiding the balance.
  const displayBalance = isPending
    ? pendingBalance.balance
    : balance ??
      (isInitialized
        ? 0
        : cached.balance !== undefined
          ? Number(cached.balance)
          : undefined);
  const dollarBalance =
    displayBalance === undefined
      ? undefined
      : tezToDollar(mutezToTez(displayBalance).toFixed());

  useEffect(() => {
    if (!isPending && isInitialized && balance !== undefined) {
      writeCachedAccountAmounts(network.name, pkh, { balance: balance.toString() });
    }
  }, [balance, isInitialized, isPending, network.name, pkh]);

  return { displayBalance, dollarBalance, isPending, showDollarAmounts };
};
