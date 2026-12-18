import { ExperimentalNetworks } from "@amami/tezos";
import { useMemo } from "react";
import { useDispatch } from "react-redux";

import { useAppSelector } from "./useAppSelector";
import { assetsActions, networksActions } from "../slices";

export const useSelectedNetwork = () => useAppSelector(s => s.networks.current);

export const useAvailableNetworks = () => {
  const availableNetworks = useAppSelector(s => s.networks.available);

  return useMemo(() => {
    const missing = ExperimentalNetworks.filter(
      experimental => !availableNetworks.some(network => network.name === experimental.name)
    );
    return missing.length > 0 ? [...availableNetworks, ...missing] : availableNetworks;
  }, [availableNetworks]);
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
