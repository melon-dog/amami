import {
  type Network as BeaconNetwork,
  networkTypeFromTezosCaip2,
} from "@tezos-x/octez.connect-wallet";

/**
 * Legacy Beacon messages carry a {@link BeaconNetwork} object, while
 * multi-network requests carry a CAIP-2 chain id string.
 */
export type BeaconNetworkInfo = BeaconNetwork | string;

/**
 * Resolves the network name used by Amami from either the legacy Beacon
 * network object or the CAIP-2 chain id of multi-network requests.
 * Unknown chain ids are returned as-is so they can be reported as unsupported.
 */
export const beaconNetworkName = (network: BeaconNetworkInfo): string =>
  typeof network === "string" ? (networkTypeFromTezosCaip2(network) ?? network) : network.type;
