import {
  useAccountBalance,
  useAccountDelegate,
  useGetAccountStakedBalance,
  useIsAssetsInitialized,
  useSelectedNetwork,
} from "@amami/state";
import { type RawPkh, prettyTezAmount } from "@amami/tezos";

import { memo, useEffect, useMemo } from "react";

import { useTzaBalance } from "../StatefulAccounts/useTzaBalance";
import {
  readCachedAccountAmounts,
  writeCachedAccountAmounts,
} from "../../utils/cached-account-amounts";

/**
 * Right-hand side of an account tile: spendable balance, staked balance and
 * delegation status.
 *
 * Kept as a separate, memoized component so account-state updates only
 * re-render this column instead of the whole tile and its NFTs.
 */
export const AccountTileBalances = memo(function AccountTileBalances({
  pkh,
  pending = false,
}: {
  pkh: RawPkh;
  pending?: boolean;
}) {
  const balance = useAccountBalance(pkh);
  const stakedBalance = useGetAccountStakedBalance(pkh);
  const currentDelegate = useAccountDelegate(pkh);
  const isInitialized = useIsAssetsInitialized();
  const network = useSelectedNetwork();
  // Pending tza accounts are not polled with the regular assets.
  const pendingBalance = useTzaBalance(pending ? pkh : undefined, network);

  const cached = useMemo(
    () => readCachedAccountAmounts(network.name, pkh),
    [network.name, pkh]
  );

  // While the assets load, show the last known amounts; once loaded, an
  // unrevealed or empty account shows 0 instead of nothing.
  const displayBalance = pending
    ? pendingBalance.balance
    : balance ?? (isInitialized ? 0 : cached.balance !== undefined ? Number(cached.balance) : undefined);
  const stakedAmount =
    stakedBalance > 0
      ? stakedBalance
      : !isInitialized && cached.staked
        ? Number(cached.staked)
        : 0;
  const stakedTez = stakedAmount > 0 ? prettyTezAmount(stakedAmount) : null;

  useEffect(() => {
    if (!isInitialized || pending) {
      return;
    }

    writeCachedAccountAmounts(network.name, pkh, {
      ...(balance !== undefined ? { balance: balance.toString() } : {}),
      staked: stakedBalance.toString(),
    });
  }, [balance, isInitialized, network.name, pending, pkh, stakedBalance]);

  return (
    <div className="flex flex-col">
      {displayBalance !== undefined && (
        <p className="self-end font-mono text-base font-medium" data-testid="balance">
          {prettyTezAmount(displayBalance)}
        </p>
      )}
      <p
        className="text-end text-sm font-normal text-text-subtle select-none"
        data-testid={stakedTez ? "staked-balance" : "is-delegated"}
      >
        {stakedTez
          ? (
            <>
              <span className="font-sans">Staked: </span>
              <span className="font-mono">{stakedTez}</span>
            </>
          )
          : currentDelegate
            ? "Delegated"
            : <>&nbsp;</>}
      </p>
    </div>
  );
});
