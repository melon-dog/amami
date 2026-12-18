import { test as base, expect } from "@playwright/test";

import { installRpcProxy } from "./rpc-proxy";

export const test = base.extend({
  context: async ({ context }, provide) => {
    await installRpcProxy(context);
    await provide(context);
  },
});

export { expect };
