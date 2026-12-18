import { CustomError } from "@amami/utils";

import { type Network, type NetworkName } from "./types";

export const MAINNET: Network = {
  name: "mainnet",
  // the previous default (mainnet.tezos.ecadinfra.com) was shut down along with ghostnet
  rpcUrl: "https://rpc.tzbeta.net",
  tzktApiUrl: "https://api.mainnet.tzkt.io",
  tzktExplorerUrl: "https://tzkt.io",
};

export const SHADOWNET: Network = {
  name: "shadownet",
  rpcUrl: "https://rpc.shadownet.teztnets.com",
  tzktApiUrl: "https://api.shadownet.tzkt.io",
  tzktExplorerUrl: "https://shadownet.tzkt.io",
  buyTezUrl: "https://faucet.shadownet.teztnets.com/",
};

/**
 * Quantumnet is the experimental post-quantum test network. It is developer-only:
 * it stays outside {@link DefaultNetworks}, has no TzKT indexer and is only
 * exposed by the UI in development builds.
 */
export const QUANTUMNET: Network = {
  name: "quantumnet",
  rpcUrl: "https://quantumnet.pqpark.dal.nomadic-labs.com/rpc",
  buyTezUrl: "https://quantumnet-faucet.pqpark.dal.nomadic-labs.com/",
  experimental: true,
};

export class NetworkIndexerUnavailableError extends CustomError {
  constructor(networkName: NetworkName) {
    super(`Network "${networkName}" has no TzKT indexer configured.`);
    this.name = "NetworkIndexerUnavailableError";
  }
}

export const hasIndexer = (network: Network): boolean =>
  typeof network.tzktApiUrl === "string" && network.tzktApiUrl.length > 0;

export const getTzktApiUrl = (network: Network): string => {
  if (!network.tzktApiUrl) {
    throw new NetworkIndexerUnavailableError(network.name);
  }
  return network.tzktApiUrl;
};

/**
 * Ghostnet was sunset in May 2026 — use {@link SHADOWNET} instead.
 * Kept only as a test fixture and for the persisted-state migration;
 * not part of {@link DefaultNetworks} anymore.
 */
export const GHOSTNET: Network = {
  name: "ghostnet",
  rpcUrl: "https://ghostnet.tezos.ecadinfra.com",
  tzktApiUrl: "https://api.ghostnet.tzkt.io",
  tzktExplorerUrl: "https://ghostnet.tzkt.io",
  buyTezUrl: "https://faucet.ghostnet.teztnets.com/",
};

export const isDefault = (network: Network) => !!DefaultNetworks.find(n => n.name === network.name);

export const DefaultNetworks: Network[] = [MAINNET, SHADOWNET];

export const getObjktUrl = (network: Network) =>
  network.name === "shadownet" ? "https://shadownet.objkt.com/" : "https://objkt.com";
