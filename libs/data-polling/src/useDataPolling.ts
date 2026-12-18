import { assetsActions, useAppDispatch, useSelectedNetwork } from "@amami/state";
import { hasIndexer } from "@amami/tezos";
import { fromUnixTime, max } from "@amami/utils";
import { useEffect, useRef } from "react";

import { usePollAccountStates } from "./usePollAccountStates";
import { usePollBakers } from "./usePollBakers";
import { usePollBlock } from "./usePollBlock";
import { usePollConversionRate } from "./usePollConversionRate";
import { usePollMultisigs } from "./usePollMultisigs";
import { usePollPendingOperations } from "./usePollPendingOperations";
import { usePollProtocolSettings } from "./usePollProtocolSettings";
import { usePollTokenBalances } from "./usePollTokenBalances";
import { usePollUnstakeRequests } from "./usePollUnstakeRequests";

export const useDataPolling = () => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();
  const lastUpdatedMinute = useRef<number | null>(null);

  const accountStates = usePollAccountStates();
  const tokenBalances = usePollTokenBalances();

  const pollers = [
    accountStates,
    usePollBakers(),
    usePollBlock(),
    usePollConversionRate(),
    usePollMultisigs(),
    usePollPendingOperations(),
    usePollProtocolSettings(),
    tokenBalances,
    usePollUnstakeRequests(),
  ];

  const isFetching = pollers.some(poller => poller.isFetching);
  const lastUpdatedAt = max(pollers.map(poller => poller.dataUpdatedAt));
  const isInitialized =
    accountStates.isFetched && (!hasIndexer(network) || tokenBalances.isFetched);

  useEffect(() => {
    dispatch(assetsActions.setIsLoading(isFetching));

    if (!isFetching && lastUpdatedAt) {
      const minute = Math.floor(lastUpdatedAt / 60_000);

      if (lastUpdatedMinute.current !== minute) {
        lastUpdatedMinute.current = minute;
        dispatch(
          assetsActions.setLastTimeUpdated(
            fromUnixTime(Math.round(lastUpdatedAt / 1000)).toUTCString()
          )
        );
      }
    }
  }, [dispatch, isFetching, lastUpdatedAt]);

  useEffect(() => {
    dispatch(assetsActions.setIsInitialized(isInitialized));
  }, [dispatch, isInitialized]);

  return {
    isFetching,
  };
};
