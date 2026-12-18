import { assetsActions, useAppDispatch, useSelectedNetwork } from "@amami/state";
import { BLOCK_TIME, hasIndexer } from "@amami/tezos";
import { getLatestBlock } from "@amami/tzkt";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { useReactQueryErrorHandler } from "./useReactQueryErrorHandler";
import { useRefetchTrigger } from "./useRefetchTrigger";

export const usePollBlock = () => {
  const dispatch = useAppDispatch();
  const handleError = useReactQueryErrorHandler();
  const network = useSelectedNetwork();
  const refetchTrigger = useRefetchTrigger();

  const query = useQuery({
    queryKey: ["latestBlock", dispatch, network, refetchTrigger],
    queryFn: () => getLatestBlock(network),
    retry: false, // retries are handled by the underlying functions
    refetchInterval: BLOCK_TIME,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
    enabled: hasIndexer(network),
  });

  const block = query.data;

  useEffect(() => {
    block && dispatch(assetsActions.updateBlock(block));
  }, [dispatch, block]);

  handleError(query.error);

  return query;
};
