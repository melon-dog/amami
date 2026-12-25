import { Skeleton } from "@amami/components";
import {
  useIsAssetsInitialized,
  useShowDollarAmounts,
  useSpendableBalanceOfAllAccounts,
  useStakedBalanceOfAllAccounts,
  useTezToDollar,
} from "@amami/state";
import { formatUsdAmount, mutezToTez, prettyTezAmount } from "@amami/tezos";

import { BigNumber } from "bignumber.js";
import { useEffect, useMemo } from "react";

import { TezRecapDisplay } from "./TezRecapDisplay";
import { usePendingTzaBalances } from "./StatefulAccounts/usePendingTzaBalances";
import { readCachedSection, writeCachedAmount } from "../utils/cached-sidebar-balances";

export const TotalBalance = ({ network }: { network: string }) => {
  const balance = useSpendableBalanceOfAllAccounts();
  const pendingMutez = usePendingTzaBalances();
  const tezToDollar = useTezToDollar();
  const showDollarAmounts = useShowDollarAmounts();
  const isInitialized = useIsAssetsInitialized();
  const cached = useMemo(() => readCachedSection(network).balance, [network]);

  // With no fetched balances the selector returns null: show the last known
  // value (or 0 once the assets are loaded) instead of keeping the skeleton.
  const mutez = balance?.mutez ?? cached?.mutez ?? (isInitialized ? "0" : undefined);
  // Pending tza balances are read separately from RPC and are not cached.
  const totalMutez = useMemo(
    () =>
      pendingMutez === 0
        ? mutez
        : mutez === undefined
          ? String(pendingMutez)
          : BigNumber(mutez).plus(pendingMutez).toFixed(),
    [mutez, pendingMutez]
  );
  const usd = showDollarAmounts
    ? pendingMutez === 0
      ? balance?.usd ?? (cached?.usd ? BigNumber(cached.usd) : undefined)
      : totalMutez !== undefined
        ? tezToDollar(mutezToTez(totalMutez).toFixed())
        : undefined
    : undefined;

  useEffect(() => {
    if (balance) {
      writeCachedAmount(network, "balance", {
        mutez: balance.mutez,
        usd: balance.usd?.toString(),
      });
    }
  }, [balance, network]);

  return (
    <div className="mbs-4" data-testid="total-balance">
      <p className="
        mbe-1 text-xs tracking-wide text-text-subtle uppercase select-none
      ">Balance</p>
      <div className={showDollarAmounts ? "min-block-12.5" : "min-block-6"}>
        {totalMutez !== undefined ? (
          <TezRecapDisplay balance={totalMutez} dollarBalance={usd} />
        ) : (
          <div
            aria-label="Loading total balance"
            data-testid="total-balance-skeleton"
            role="status"
          >
            <div className="flex items-center block-6">
              <Skeleton className="rounded-sm block-4 inline-24" />
            </div>
            {showDollarAmounts && (
              <div className="mbs-1.5 flex items-center block-5">
                <Skeleton className="rounded-sm block-3 inline-16" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const StakedTotal = ({ network }: { network: string }) => {
  const staked = useStakedBalanceOfAllAccounts();
  const showDollarAmounts = useShowDollarAmounts();
  const isInitialized = useIsAssetsInitialized();
  const cached = useMemo(() => readCachedSection(network).staked, [network]);

  // With no staked balances the selector returns null: show the last known
  // value (or 0 once the assets are loaded) instead of keeping the skeleton.
  const mutez = staked?.mutez ?? cached?.mutez ?? (isInitialized ? "0" : undefined);
  const usd = showDollarAmounts ? staked?.usd ?? cached?.usd : undefined;

  useEffect(() => {
    if (staked) {
      writeCachedAmount(network, "staked", {
        mutez: staked.mutez,
        usd: staked.usd?.toString(),
      });
    }
  }, [staked, network]);

  if (mutez !== undefined && Number(mutez) === 0) {
    return null;
  }

  return (
    <div className="mbs-4 mbe-9.25" data-testid="total-staked">
      <p className="
        mbe-1 text-xs tracking-wide text-text-subtle uppercase select-none
      ">Staked</p>
      <div className={showDollarAmounts ? "min-block-10" : "min-block-5"}>
        {mutez !== undefined ? (
          <>
            <p className="truncate font-mono text-sm text-text">{prettyTezAmount(mutez)}</p>
            {usd && (
              <p className="mbs-0.5 truncate font-mono text-xs text-text-subtle">
                {formatUsdAmount(usd)}
              </p>
            )}
          </>
        ) : (
          <>
            <Skeleton className="rounded-sm block-5 inline-16" />
            {showDollarAmounts && <Skeleton className="
              mbs-0.5 rounded-sm block-4.5 inline-12
            " />}
          </>
        )}
      </div>
    </div>
  );
};
