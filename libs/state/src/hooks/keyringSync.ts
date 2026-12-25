import { type ImplicitAccount } from "@amami/core";
import { type Network, mapWithConcurrency } from "@amami/tezos";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "react-redux";

import { useAppDispatch } from "./useAppDispatch";
import { type RootState } from "../store";
import { syncAccountKeyring } from "../keyringSync";

const SYNC_CONCURRENCY = 4;

const syncKey = (network: Network, pkh: string) =>
  `${network.name}|${network.rpcUrl}|${pkh}`;

export const useSyncAccountKeyring = () => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();

  return useCallback(
    (account: ImplicitAccount, network: Network) =>
      syncAccountKeyring(
        { dispatch, getState: store.getState },
        account,
        network
      ),
    [dispatch, store]
  );
};

/** Whether the keyring of the given account is still being checked on-chain. */
export const useSyncAccountKeyringOnMount = (
  account: ImplicitAccount | undefined,
  network: Network
): boolean => {
  const sync = useSyncAccountKeyring();
  const accountRef = useRef(account);
  accountRef.current = account;
  const networkRef = useRef(network);
  networkRef.current = network;
  const pkh = account?.address.pkh;
  const key = pkh ? syncKey(network, pkh) : undefined;
  const [settledKey, setSettledKey] = useState<string>();

  useEffect(() => {
    const current = accountRef.current;
    if (!current || !key) {
      return;
    }
    let cancelled = false;
    void sync(current, networkRef.current)
      .catch(() => {
        // Cache remains visible as stale; sensitive actions handle the error.
      })
      .finally(() => {
        if (!cancelled) {
          setSettledKey(key);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, sync]);

  return key !== undefined && settledKey !== key;
};

/**
 * Checks the on-chain keyring of the given accounts on mount, limited to a few
 * concurrent requests. Returns the addresses which are still pending a check.
 */
export const useSyncAccountKeyringsOnMount = (
  accounts: ImplicitAccount[],
  network: Network
): ReadonlySet<string> => {
  const sync = useSyncAccountKeyring();
  const accountsRef = useRef(accounts);
  accountsRef.current = accounts;
  const networkRef = useRef(network);
  networkRef.current = network;
  const pkhsKey = accounts.map(account => account.address.pkh).join(",");
  const networkKey = `${network.name}|${network.rpcUrl}`;
  const startedRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);
  const [completed, setCompleted] = useState<ReadonlySet<string>>(
    () => new Set()
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const targetNetwork = networkRef.current;
    const targets = accountsRef.current.filter(account => {
      const checkKey = syncKey(targetNetwork, account.address.pkh);
      if (startedRef.current.has(checkKey)) {
        return false;
      }
      startedRef.current.add(checkKey);
      return true;
    });
    if (targets.length === 0) {
      return;
    }
    void mapWithConcurrency(targets, SYNC_CONCURRENCY, async account => {
      try {
        await sync(account, targetNetwork);
      } catch {
        // Fall back to the cached keyring.
      }
      if (mountedRef.current) {
        const checkedKey = syncKey(targetNetwork, account.address.pkh);
        setCompleted(current =>
          current.has(checkedKey) ? current : new Set(current).add(checkedKey)
        );
      }
    });
  }, [networkKey, pkhsKey, sync]);

  return useMemo(() => {
    const pending = new Set<string>();
    for (const account of accounts) {
      const pkh = account.address.pkh;
      if (!completed.has(syncKey(network, pkh))) {
        pending.add(pkh);
      }
    }
    return pending;
  }, [accounts, completed, network]);
};
