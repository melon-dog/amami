import { QUANTUMNET } from "@amami/tezos";
import { useMemo } from "react";
import { useDispatch } from "react-redux";

import { useAppSelector } from "./useAppSelector";
import { assetsActions, networksActions } from "../slices";

export const useSelectedNetwork = () => useAppSelector(s => s.networks.current);

const INCLUDE_DEV_NETWORKS = import.meta.env.DEV && import.meta.env.MODE !== "test";

export const useAvailableNetworks = () => {
  const availableNetworks = useAppSelector(s => s.networks.available);

  return useMemo(
    () =>
      INCLUDE_DEV_NETWORKS && !availableNetworks.some(network => network.name === QUANTUMNET.name)
        ? [...availableNetworks, QUANTUMNET]
        : availableNetworks,
    [availableNetworks]
  );
};

export const useFindNetwork = () => {
  const availableNetworks = useAvailableNetworks();

  return (name: string) =>
    availableNetworks.find(network => network.name.toLowerCase() === name.toLowerCase());
};

/**
 * Changes network
 * Also cleans accounts state (such as balance, staked balance, etc.)
 */
export const useSelectNetwork = () => {
  const availableNetworks = useAvailableNetworks();
  const dispatch = useDispatch();

  return (name: string) => {
    const network = availableNetworks.find(network => network.name === name);
    if (!network) {
      return;
    }
    dispatch(networksActions.setCurrent(network));
    dispatch(assetsActions.cleanAccountStates());
  };
};
