import { useSelectedNetwork } from "@amami/state";

import { useCallback } from "react";

export const MAINNET_BUY_TEZ_URL = "https://tezos.com/get-started/#get-tez";

/**
 * Opens the external buy-tez link: tezos.com on mainnet and the faucet configured
 * on the network (e.g. shadownet) everywhere else.
 */
export const useOpenBuyTez = () => {
  const network = useSelectedNetwork();

  return useCallback(() => {
    const url = network.name === "mainnet" ? MAINNET_BUY_TEZ_URL : network.buyTezUrl;
    if (!url) {
      return;
    }

    window.open(url, "_blank", "noopener,noreferrer");
  }, [network.buyTezUrl, network.name]);
};
