import {
  assetsActions,
  tokensActions,
  useAppDispatch,
  useSelectedNetwork,
  useVisibleAccounts,
} from "@amami/state";
import { BLOCK_TIME, hasIndexer } from "@amami/tezos";
import { getTokenBalances } from "@amami/tzkt";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { useReactQueryErrorHandler } from "./useReactQueryErrorHandler";
import { useRefetchTrigger } from "./useRefetchTrigger";

export const usePollTokenBalances = () => {
  const dispatch = useAppDispatch();
  const handleError = useReactQueryErrorHandler();
  const network = useSelectedNetwork();
  const refetchTrigger = useRefetchTrigger();
  const addresses = useVisibleAccounts().map(account => account.address.pkh);

  const query = useQuery({
    queryKey: ["tokenBalances", network, addresses, refetchTrigger],
    queryFn: () => getTokenBalances(addresses, network),
    retry: false, // retries are handled by the underlying functions
    refetchInterval: BLOCK_TIME,
    select: tokenBalances => tokenBalances.flat(),
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
    enabled: hasIndexer(network),
  });

  const tokenBalances = query.data;

  useEffect(() => {
    if (!tokenBalances) {
      return;
    }

    const tokens = tokenBalances.map(({ token, lastLevel }) => ({ ...token, lastLevel }));
    dispatch(tokensActions.addTokens({ network, tokens }));
    dispatch(assetsActions.updateTokenBalance(tokenBalances));
  }, [dispatch, tokenBalances, network]);

  handleError(query.error);

  return query;
};
