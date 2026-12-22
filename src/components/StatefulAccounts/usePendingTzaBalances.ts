import { usePendingTzaAccounts, useSelectedNetwork } from "@amami/state";
import { getRpcAccountStates } from "@amami/tezos";
import { useEffect, useMemo, useRef, useState } from "react";

const REFRESH_INTERVAL = 30_000;

/**
 * Total tez held by the pending `tza` accounts of the selected network. Read
 * from RPC because the assets poll only covers accounts the indexer knows.
 */
export const usePendingTzaBalances = (): number => {
  const network = useSelectedNetwork();
  const pendingAccounts = usePendingTzaAccounts();
  const addressesKey = useMemo(
    () =>
      pendingAccounts
        .map(entry => entry.account.address.pkh)
        .sort()
        .join(","),
    [pendingAccounts]
  );
  const [balances, setBalances] = useState<Record<string, number>>({});
  const requestRef = useRef(0);

  useEffect(() => {
    const pkhs = addressesKey.split(",").filter(Boolean);
    if (pkhs.length === 0) {
      setBalances({});
      return;
    }
    let cancelled = false;
    const load = async () => {
      const requestId = ++requestRef.current;
      try {
        const states = await getRpcAccountStates(pkhs, network);
        if (!cancelled && requestId === requestRef.current) {
          setBalances(
            Object.fromEntries(
              states.map((state, index) => [pkhs[index], state.balance])
            )
          );
        }
      } catch {
        // Counterfactual addresses may not exist on-chain yet.
      }
    };
    void load();
    const interval = setInterval(() => void load(), REFRESH_INTERVAL);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [addressesKey, network]);

  return Object.values(balances).reduce(
    (total, balance) => total + balance,
    0
  );
};
