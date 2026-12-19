import { assetsActions, useAppDispatch, useSelectedNetwork, useVisibleAccounts } from "@amami/state";
import { BLOCK_TIME, hasIndexer } from "@amami/tezos";
import { getPendingUnstakeRequests } from "@amami/tzkt";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { useReactQueryErrorHandler } from "./useReactQueryErrorHandler";
import { useRefetchTrigger } from "./useRefetchTrigger";

export const usePollUnstakeRequests = () => {
  const dispatch = useAppDispatch();
  const handleError = useReactQueryErrorHandler();
  const network = useSelectedNetwork();
  const refetchTrigger = useRefetchTrigger();
  const addresses = useVisibleAccounts().map(account => account.address.pkh);

  const query = useQuery({
    queryKey: ["unstakeRequests", dispatch, network, addresses, refetchTrigger],
    queryFn: () => getPendingUnstakeRequests(network, addresses),
    retry: false, // retries are handled by the underlying functions
    refetchInterval: BLOCK_TIME,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
    enabled: hasIndexer(network),
  });

  const unstakeRequests = query.data;

  useEffect(() => {
    unstakeRequests && dispatch(assetsActions.updateUnstakeRequests(unstakeRequests));
  }, [dispatch, unstakeRequests]);

  handleError(query.error);

  return query;
};
