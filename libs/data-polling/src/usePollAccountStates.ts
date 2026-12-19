import { assetsActions, useAppDispatch, useSelectedNetwork, useVisibleAccounts } from "@amami/state";
import { BLOCK_TIME, hasIndexer } from "@amami/tezos";
import { getAccounts } from "@amami/tzkt";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { useReactQueryErrorHandler } from "./useReactQueryErrorHandler";
import { useRefetchTrigger } from "./useRefetchTrigger";

// RPC-only networks make one request per balance/delegate field; poll less often
// to avoid overwhelming public developer nodes, and back off while they error.
const RPC_ONLY_POLL_INTERVAL = 12_000;
const RPC_ONLY_ERROR_POLL_INTERVAL = 30_000;

export const usePollAccountStates = () => {
  const dispatch = useAppDispatch();
  const handleError = useReactQueryErrorHandler();
  const network = useSelectedNetwork();
  const refetchTrigger = useRefetchTrigger();
  const addresses = useVisibleAccounts().map(account => account.address.pkh);

  const query = useQuery({
    queryKey: ["accountStates", network, addresses, refetchTrigger],
    queryFn: () => getAccounts(addresses, network),
    retry: false, // retries are handled by the underlying functions
    refetchInterval: query => {
      if (hasIndexer(network)) {
        return BLOCK_TIME;
      }
      return query.state.status === "error"
        ? RPC_ONLY_ERROR_POLL_INTERVAL
        : RPC_ONLY_POLL_INTERVAL;
    },
    select: accountStates => accountStates.flat(),
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
  });

  const accountStates = query.data;

  useEffect(() => {
    accountStates && dispatch(assetsActions.updateAccountStates(accountStates));
  }, [dispatch, accountStates]);

  handleError(query.error);

  return query;
};
