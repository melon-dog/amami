import { assetsActions, useAppDispatch } from "@amami/state";
import { getTezosPriceInUSD } from "@amami/tzkt";
import { useQuery } from "@tanstack/react-query";
import { minutesToMilliseconds } from "@amami/utils";
import { useEffect } from "react";

import { useReactQueryErrorHandler } from "./useReactQueryErrorHandler";

const CONVERSION_RATE_REFRESH_RATE = minutesToMilliseconds(5);

export const usePollConversionRate = () => {
  const dispatch = useAppDispatch();
  const handleError = useReactQueryErrorHandler();

  const query = useQuery({
    queryKey: ["conversionRate", dispatch],
    // The price can legitimately be unavailable (undefined).
    queryFn: getTezosPriceInUSD,
    refetchInterval: CONVERSION_RATE_REFRESH_RATE,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
  });

  const rate = query.data;

  useEffect(() => {
    dispatch(assetsActions.updateConversionRate(rate));
  }, [dispatch, rate]);

  handleError(query.error);

  return query;
};
