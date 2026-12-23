import { RpcClient } from "@taquito/rpc";
import { CustomError } from "@amami/utils";

import { getTzktApiUrl, hasIndexer } from "./Network";
import { type Network, type RawPkh } from "./types";

const RPC_CONTRACTS_PATH = "/chains/main/blocks/head/context/contracts";
const RPC_DELEGATES_PATH = "/chains/main/blocks/head/context/delegates";

const rpcBaseUrl = (network: Network): string => network.rpcUrl.replace(/\/+$/, "");
const RPC_RETRY_DELAY_MS = 300;

const sleep = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

const isRetryableRpcStatus = (status: number): boolean =>
  status === 502 || status === 503 || status === 504;

const fetchRpcEndpoint = async (
  url: string,
  attempt = 0
): Promise<{ found: boolean; data: unknown }> => {
  let response: Response;
  try {
    response = await fetch(url);
  } catch (error) {
    if (attempt === 0) {
      await sleep(RPC_RETRY_DELAY_MS);
      return fetchRpcEndpoint(url, attempt + 1);
    }
    throw error;
  }
  if (response.status === 404) {
    return { found: false, data: null };
  }
  if (response.ok) {
    return { found: true, data: await response.json() };
  }
  if (isRetryableRpcStatus(response.status) && attempt === 0) {
    await sleep(RPC_RETRY_DELAY_MS);
    return fetchRpcEndpoint(url, attempt + 1);
  }
  throw new CustomError(`RPC request failed for ${url} (${response.status}).`);
};

export const fetchRpcJson = async (url: string): Promise<unknown> => {
  const response = await fetchRpcEndpoint(url);
  if (!response.found) {
    throw new CustomError(`RPC request failed for ${url} (404).`);
  }
  return response.data;
};

/** Runs `mapper` over `items` with at most `concurrency` promises in flight. */
export const mapWithConcurrency = async <T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>
): Promise<R[]> => {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  const worker = async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index]);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker())
  );
  return results;
};

const parseRpcMutez = (value: unknown): number => {
  if (value === null || value === undefined || value === "") {
    return 0;
  }
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new CustomError(`Invalid mutez amount returned by RPC: ${String(value)}`);
  }
  return amount;
};

export type RpcAccountState = {
  address: RawPkh;
  /** Spendable plus staked balance, paired with stakedBalance for the slice. */
  balance: number;
  stakedBalance: number;
  unstakedBalance: number;
  delegate: RawPkh | null;
};

const getRpcAccountState = async (
  pkh: RawPkh,
  rpcBaseUrl: string
): Promise<RpcAccountState> => {
  const endpoint = (suffix: string) =>
    `${rpcBaseUrl}${RPC_CONTRACTS_PATH}/${pkh}/${suffix}`;

  const [balance, staked, delegate] = await Promise.all([
    fetchRpcEndpoint(endpoint("balance")),
    fetchRpcEndpoint(endpoint("staked_balance")),
    fetchRpcEndpoint(endpoint("delegate")),
  ]);
  const spendableBalance = balance.found ? parseRpcMutez(balance.data) : 0;
  const stakedBalance = staked.found ? parseRpcMutez(staked.data) : 0;

  return {
    address: pkh,
    // `updateAccountStates` derives spendable as balance - stakedBalance.
    balance: spendableBalance + stakedBalance,
    stakedBalance,
    unstakedBalance: 0,
    delegate: delegate.found && typeof delegate.data === "string" ? delegate.data : null,
  };
};

const RPC_ACCOUNT_CONCURRENCY = 2;

/** Fetches account balances and delegate from RPC for networks without an indexer. */
export const getRpcAccountStates = (
  pkhs: RawPkh[],
  network: Network
): Promise<RpcAccountState[]> => {
  const baseUrl = rpcBaseUrl(network);
  return mapWithConcurrency(pkhs, RPC_ACCOUNT_CONCURRENCY, pkh =>
    getRpcAccountState(pkh, baseUrl)
  );
};

/** Reads a contract counter directly from RPC, bypassing Taquito address validation. */
export const getRpcContractCounter = async (
  rpcUrl: string,
  address: RawPkh
): Promise<string> => {
  const response = await fetchRpcEndpoint(
    `${rpcUrl.replace(/\/+$/, "")}${RPC_CONTRACTS_PATH}/${address}`
  );
  if (!response.found) {
    return "0";
  }
  if (typeof response.data !== "object" || response.data === null) {
    throw new CustomError(`Invalid contract response returned by RPC for ${address}.`);
  }
  const counter = (response.data as { counter?: unknown }).counter;
  if (counter === undefined) {
    return "0";
  }
  if (typeof counter !== "string" && typeof counter !== "number") {
    throw new CustomError(`Invalid contract counter returned by RPC for ${address}.`);
  }
  return String(counter);
};

/** Reads the fixed upgrader address exposed by a Vienna-capable node. */
export const getRpcUpgraderAddress = async (rpcUrl: string): Promise<string> => {
  const baseUrl = rpcUrl.replace(/\/+$/, "");
  const data = await fetchRpcJson(
    `${baseUrl}/chains/main/blocks/head/context/upgrader/contract_hash`
  );
  if (typeof data !== "string" || !data.startsWith("KT1")) {
    throw new CustomError("Invalid upgrader contract address returned by RPC.");
  }
  return data;
};

export type RpcKeyringKey = {
  name: string;
  publicKey: string;
};

export type RpcKeyringState = {
  keys: RpcKeyringKey[] | null;
  authenticatorHash: string | null;
  rescueKey: string | null;
  managerKey: string | null;
};

export const getRpcChainId = async (rpcUrl: string): Promise<string> => {
  const data = await fetchRpcJson(
    `${rpcUrl.replace(/\/+$/, "")}/chains/main/chain_id`
  );
  if (typeof data !== "string" || data.length === 0) {
    throw new CustomError("Invalid chain id returned by RPC.");
  }
  return data;
};

const unwrapStringField = (value: unknown, field: string): string | null => {
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "object" && value !== null && field in value) {
    const nested = (value as Record<string, unknown>)[field];
    if (typeof nested === "string") {
      return nested;
    }
  }
  return null;
};

const parseRpcAuthenticatorKeys = (data: unknown): RpcKeyringKey[] | null => {
  if (data === null) {
    return null;
  }
  if (!Array.isArray(data)) {
    throw new CustomError("Invalid keyring returned by RPC.");
  }
  return data.map(entry => {
    if (typeof entry !== "object" || entry === null) {
      throw new CustomError("Invalid keyring entry returned by RPC.");
    }
    const record = entry as Record<string, unknown>;
    const name = record.name;
    const publicKey =
      unwrapStringField(record.key, "key") ??
      unwrapStringField(record.public_key, "public_key");
    if (typeof name !== "string" || !publicKey) {
      throw new CustomError("Invalid keyring entry returned by RPC.");
    }
    return { name, publicKey };
  });
};

const parseRpcAuthenticatorHash = (data: unknown): string | null => {
  if (data === null) {
    return null;
  }
  const raw = unwrapStringField(data, "hash");
  if (!raw) {
    throw new CustomError("Invalid authenticator hash returned by RPC.");
  }
  const normalized = raw.startsWith("0x") ? raw.slice(2) : raw;
  if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
    throw new CustomError("Invalid authenticator hash returned by RPC.");
  }
  return normalized.toLowerCase();
};

/**
 * Reads the on-chain Vienna keyring state of an account using the protocol's
 * `authenticator_keys`, `authenticator_hash` and `rescue_key` RPCs.
 */
export const getRpcKeyringState = async (
  rpcUrl: string,
  address: RawPkh
): Promise<RpcKeyringState> => {
  const baseUrl = rpcUrl.replace(/\/+$/, "");
  const endpoint = (suffix: string) =>
    `${baseUrl}/chains/main/blocks/head/context/contracts/${address}/${suffix}`;
  const [keys, authenticatorHash, rescueKey, managerKey] = await Promise.all([
    fetchRpcEndpoint(endpoint("authenticator_keys")),
    fetchRpcEndpoint(endpoint("authenticator_hash")),
    fetchRpcEndpoint(endpoint("rescue_key")),
    fetchRpcEndpoint(endpoint("manager_key")),
  ]);
  return {
    keys: keys.found ? parseRpcAuthenticatorKeys(keys.data) : null,
    authenticatorHash: authenticatorHash.found
      ? parseRpcAuthenticatorHash(authenticatorHash.data)
      : null,
    rescueKey: rescueKey.found
      ? rescueKey.data === null
        ? null
        : unwrapStringField(rescueKey.data, "key")
      : null,
    managerKey: managerKey.found
      ? managerKey.data === null
        ? null
        : unwrapStringField(managerKey.data, "key")
      : null,
  };
};

export type RpcDelegate = {
  address: RawPkh;
  stakingBalance: number;
};

const getRpcDelegate = async (
  address: RawPkh,
  baseUrl: string
): Promise<RpcDelegate> => {
  try {
    const info = await fetchRpcJson(
      `${baseUrl}${RPC_DELEGATES_PATH}/${address}`
    );
    const votingPower =
      typeof info === "object" && info !== null
        ? (info as Record<string, unknown>).current_voting_power ??
          (info as Record<string, unknown>).baking_power
        : undefined;
    return { address, stakingBalance: parseRpcMutez(votingPower) };
  } catch {
    // Keep the baker listed even if its detailed info is temporarily unavailable.
    return { address, stakingBalance: 0 };
  }
};

/** Fetches active delegates and their staking balance from RPC without an indexer. */
export const getRpcDelegates = async (network: Network): Promise<RpcDelegate[]> => {
  const baseUrl = rpcBaseUrl(network);
  const activeDelegates = await fetchRpcJson(
    `${baseUrl}${RPC_DELEGATES_PATH}?active=true`
  );
  if (!Array.isArray(activeDelegates)) {
    throw new CustomError("Invalid delegates list returned by RPC.");
  }
  const addresses = activeDelegates.filter(
    (address): address is RawPkh => typeof address === "string"
  );
  const delegates = await mapWithConcurrency(addresses, 3, address =>
    getRpcDelegate(address, baseUrl)
  );
  return delegates.sort((a, b) => b.stakingBalance - a.stakingBalance);
};

export const getProtocolSettings = (network: Network) =>
  new RpcClient(network.rpcUrl).getConstants();

export const isAccountRevealed = async (pkh: string, network: Network): Promise<boolean> => {
  if (!hasIndexer(network)) {
    return isAccountRevealedOnChain(pkh, network);
  }
  const url = `${getTzktApiUrl(network)}/v1/accounts/${pkh}?select.fields=type,revealed`;
  const { type, revealed } = await fetch(url).then(res => res.json());
  return type !== "empty" && revealed;
};

export const getManagerKey = async (pkh: string, network: Network) => {
  const managerKey = await new RpcClient(network.rpcUrl).getManagerKey(pkh);
  if (!managerKey) {
    return undefined;
  }

  return typeof managerKey === "string" ? managerKey : managerKey.key;
};

export const isAccountRevealedOnChain = async (
  pkh: string,
  network: Network
): Promise<boolean> => Boolean(await getManagerKey(pkh, network));
