import { type Curves } from "@taquito/signer";

import { type StatefulSignerConfig } from "./vienna/executionContext";

export type NetworkName = string; // must be unique

export type Network = {
  name: NetworkName;
  rpcUrl: string;
  /** Missing or empty when the network has no TzKT indexer (RPC-only). */
  tzktApiUrl?: string;
  tzktExplorerUrl?: string;
  buyTezUrl?: string;
  /** Developer-only network, not part of DefaultNetworks and marked in the UI. */
  experimental?: boolean;
};

export type RawPkh = string;

export type BigmapId = number;

export type PublicKeyPair = {
  pk: string;
  pkh: string;
};

export type ContractAddress = {
  type: "contract";
  pkh: RawPkh;
};

export type ImplicitAddress = {
  type: "implicit";
  pkh: RawPkh;
};

export type SmartRollupAddress = {
  type: "smart_rollup";
  pkh: RawPkh;
};

export type Address = ContractAddress | ImplicitAddress | SmartRollupAddress;

export type Estimation = {
  storageLimit: number;
  gasLimit: number;
  fee: number;
};
export type ExecuteParams = Estimation;

export type SignerConfig = {
  network: Network;
  /** Vienna stateful-account signing options (named-key `For_auth` operations). */
  stateful?: StatefulSignerConfig;
} & (
  | { type: "ledger"; account: { derivationPath: string; curve: Curves } }
  | { type: "mnemonic"; secretKey: string }
  | { type: "secret_key"; secretKey: string }
  | { type: "fake"; signer: { pk: string; address: ImplicitAddress; proof?: string } }
);
