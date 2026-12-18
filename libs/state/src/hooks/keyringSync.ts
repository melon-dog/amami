import { type ImplicitAccount } from "@amami/core";
import { type Network } from "@amami/tezos";
import { useCallback, useEffect, useRef } from "react";
import { useStore } from "react-redux";

import { useAppDispatch } from "./useAppDispatch";
import { type RootState } from "../store";
import { syncAccountKeyring } from "../keyringSync";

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

export const useSyncAccountKeyringOnMount = (
  account: ImplicitAccount | undefined,
  network: Network
) => {
  const sync = useSyncAccountKeyring();
  const accountRef = useRef(account);
  accountRef.current = account;
  const pkh = account?.address.pkh;

  useEffect(() => {
    const current = accountRef.current;
    if (!current) {
      return;
    }
    void sync(current, network).catch(() => {
      // Cache remains visible as stale; sensitive actions handle the error.
    });
  }, [network, pkh, sync]);
};
