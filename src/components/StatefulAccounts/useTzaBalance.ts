import { type Network, getRpcAccountStates } from "@amami/tezos";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Reads the balance of a counterfactual `tza` address directly from RPC, since
 * drafts are not part of the accounts list polled by the app.
 */
export const useTzaBalance = (pkh: string | undefined, network: Network) => {
  const [entry, setEntry] = useState<{ pkh: string; balance: number }>();
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const requestRef = useRef(0);

  const refresh = useCallback(async () => {
    if (!pkh) {
      return;
    }
    const requestId = ++requestRef.current;
    setIsLoading(true);
    try {
      const [state] = await getRpcAccountStates([pkh], network);
      if (requestId !== requestRef.current) {
        return;
      }
      setEntry({ pkh, balance: state.balance });
      setError(undefined);
    } catch (syncError) {
      if (requestId === requestRef.current) {
        setError(
          syncError instanceof Error ? syncError.message : String(syncError)
        );
      }
    } finally {
      if (requestId === requestRef.current) {
        setIsLoading(false);
      }
    }
  }, [pkh, network]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    balance: entry && entry.pkh === pkh ? entry.balance : undefined,
    error,
    isLoading,
    refresh,
  };
};
