import { type APIRequestContext, type APIResponse } from "@playwright/test";

import { SHADOWNET_RPC } from "./chain";
import { isRetryableStatus, requestGetWithRetry } from "./http";

export const TZKT_API = "https://api.shadownet.tzkt.io";

export type AccountInfo = {
  balance?: number;
  delegate?: { address: string };
  stakedBalance?: number;
};

const getJson = async <T>(
  request: APIRequestContext,
  url: string,
  fallback?: (response: APIResponse) => T
): Promise<T> => {
  const response = await requestGetWithRetry(request, url);
  if (!response.ok()) {
    if (!isRetryableStatus(response.status()) && fallback) {
      return fallback(response);
    }
    throw new Error(`TzKT request failed (${response.status()}): ${url}`);
  }
  try {
    return (await response.json()) as T;
  } catch (error) {
    throw new Error(`Invalid JSON from TzKT (${url}): ${String(error)}`, { cause: error });
  }
};

export const getAccount = async (
  request: APIRequestContext,
  pkh: string
): Promise<AccountInfo> =>
  getJson<AccountInfo>(request, `${TZKT_API}/v1/accounts/${pkh}`, () => ({}));

export const getBalance = async (request: APIRequestContext, pkh: string): Promise<number> =>
  (await getAccount(request, pkh)).balance ?? 0;

export const getDelegate = async (
  request: APIRequestContext,
  pkh: string
): Promise<string | undefined> => {
  const response = await requestGetWithRetry(
    request,
    `${SHADOWNET_RPC}/chains/main/blocks/head/context/contracts/${pkh}/delegate`
  );
  if (response.status() === 404) {
    return undefined;
  }
  if (!response.ok()) {
    throw new Error(`Could not read delegate for ${pkh}: ${response.status()}`);
  }
  const body = await response.text();
  try {
    const delegate = JSON.parse(body);

    return typeof delegate === "string" ? delegate : undefined;
  } catch {
    return undefined;
  }
};

export const getStakedBalance = async (
  request: APIRequestContext,
  pkh: string
): Promise<number> => (await getAccount(request, pkh)).stakedBalance ?? 0;

export const getTokenBalance = async (
  request: APIRequestContext,
  { account, contract, tokenId = "0" }: { account: string; contract: string; tokenId?: string }
): Promise<number> => {
  const balances = await getJson<Array<{ balance: string }>>(
    request,
    `${TZKT_API}/v1/tokens/balances?account=${account}&token.contract=${contract}` +
      `&token.tokenId=${tokenId}`,
    () => []
  );

  return Number(balances[0]?.balance ?? 0);
};

export type StakingAction = {
  action: "stake" | "unstake";
  requestedAmount: number;
  status: string;
};

/** Staking operations sent by the account, newest first. */
export const getStakingActions = async (
  request: APIRequestContext,
  pkh: string
): Promise<StakingAction[]> => {
  const response = await requestGetWithRetry(
    request,
    `${TZKT_API}/v1/operations/staking?sender=${pkh}&sort.desc=id&limit=1000` +
      `&select=action,requestedAmount,status`
  );
  if (!response.ok()) {
    if (!isRetryableStatus(response.status())) {
      return [];
    }
    throw new Error(`TzKT staking request failed (${response.status()})`);
  }
  try {
    return (await response.json()) as StakingAction[];
  } catch (error) {
    throw new Error(`Invalid json from TzKT staking request: ${String(error)}`, { cause: error });
  }
};

// The chain rejects delegating to the current delegate (`delegate.unchanged`).
export const getBaker = async (
  request: APIRequestContext,
  currentDelegate?: string
): Promise<string> => {
  const bakers = await getJson<string[]>(
    request,
    `${TZKT_API}/v1/delegates?active=true&select=address&limit=10`,
    () => []
  );
  const baker = bakers.find(candidate => candidate !== currentDelegate) ?? bakers[0];
  if (!baker) {
    throw new Error("No active baker found on TzKT");
  }

  return baker;
};
