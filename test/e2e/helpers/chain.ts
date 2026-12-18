import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect } from "@playwright/test";

import { fetchWithRetry } from "./http";

export const SHADOWNET_RPC = "https://shadownet.smartpy.io";
export const OFFICIAL_SHADOWNET_RPC = "https://rpc.shadownet.teztnets.com";

export type ChainFixtures = {
  fa12: string;
  fa2: string;
  tokenName: string;
  nftName: string;
};

const FIXTURES_FILE = path.resolve(".e2e-chain.json");

/** Addresses of the token contracts originated on shadownet by the chain setup. */
export const readChainFixtures = (): ChainFixtures | undefined => {
  if (!existsSync(FIXTURES_FILE)) {
    return undefined;
  }

  return JSON.parse(readFileSync(FIXTURES_FILE, "utf8"));
};

export const writeChainFixtures = (fixtures: ChainFixtures) =>
  writeFileSync(FIXTURES_FILE, JSON.stringify(fixtures, null, 2));

const getCounter = async (pkh: string): Promise<number> => {
  const response = await fetchWithRetry(
    `${SHADOWNET_RPC}/chains/main/blocks/head/context/contracts/${pkh}/counter`
  );
  if (!response.ok) {
    throw new Error(`Could not read counter for ${pkh}: ${response.status}`);
  }

  return Number(await response.json());
};

export const getShadownetChainId = async (): Promise<string> => {
  const response = await fetchWithRetry(`${SHADOWNET_RPC}/chains/main/chain_id`);
  if (!response.ok) {
    throw new Error(`Could not read Shadownet chain ID: ${response.status}`);
  }

  return (await response.json()) as string;
};

export const getShadownetBranch = async (): Promise<string> => {
  const response = await fetchWithRetry(
    `${SHADOWNET_RPC}/chains/main/blocks/head/header`
  );
  if (!response.ok) {
    throw new Error(`Could not read Shadownet head header: ${response.status}`);
  }
  const header = (await response.json()) as { hash: string };

  return header.hash;
};

/**
 * Runs an operation and waits until the node accounts for it.
 *
 * Taquito reads the operation counter from the node head, so two operations
 * injected from the same account within the same block would share a counter
 * and one of them gets dropped from the mempool.
 */
export const runAndWaitForCounter = async (pkh: string, action: () => Promise<void>) => {
  const counter = await getCounter(pkh);
  await action();
  await expect.poll(() => getCounter(pkh), { timeout: 120_000 }).toBeGreaterThan(counter);
};
