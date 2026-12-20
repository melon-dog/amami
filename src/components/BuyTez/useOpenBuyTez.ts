import { useSelectedNetwork } from "@amami/state";

import { useCallback } from "react";

import { openExternalUrl } from "../../utils/open-external-url";

export const MAINNET_BUY_TEZ_URL = "https://tezos.com/get-started/#get-tez";

/**
 * Opens the external buy-tez link: tezos.com on mainnet and the faucet configured
 * on the network (e.g. shadownet) everywhere else.
 */
export const useOpenBuyTez = () => {
  const network = useSelectedNetwork();

  return useCallback(() => {
    const url = network.name === "mainnet" ? MAINNET_BUY_TEZ_URL : network.buyTezUrl;

    openExternalUrl(url);
  }, [network.buyTezUrl, network.name]);
};
