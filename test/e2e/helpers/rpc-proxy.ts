import { type BrowserContext, type Route } from "@playwright/test";

import { OFFICIAL_SHADOWNET_RPC, SHADOWNET_RPC } from "./chain";

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
const MAX_ATTEMPTS = 5;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const isRetryable = (status: number) => RETRYABLE_STATUSES.has(status);

const upstreamFor = (url: URL) =>
  // The official node supports the BLS aggregation RPCs used by native
  // multisig flows; SmartPy serves the rest more reliably.
  url.pathname.startsWith("/bls/") ? OFFICIAL_SHADOWNET_RPC : SHADOWNET_RPC;

const forward = async (route: Route) => {
  const url = new URL(route.request().url());
  const upstreamUrl = `${upstreamFor(url)}${url.pathname}${url.search}`;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await route.fetch({ url: upstreamUrl });
      if (!isRetryable(response.status()) || attempt === MAX_ATTEMPTS - 1) {
        await route.fulfill({ response });
        return;
      }
    } catch {
      if (attempt === MAX_ATTEMPTS - 1) {
        await route.abort("failed");
        return;
      }
    }
    await sleep(250 * (attempt + 1));
  }
};

/**
 * Routes the browser RPC calls through a working Shadownet RPC so e2e specs
 * are not affected by intermittent 503s from the official public endpoint.
 */
export const installRpcProxy = async (context: BrowserContext) => {
  await context.route(`${OFFICIAL_SHADOWNET_RPC}/**`, forward);
};
