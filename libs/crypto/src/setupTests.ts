import { webcrypto } from "node:crypto";
import { TextDecoder, TextEncoder } from "node:util";

import { mockLocalStorage } from "@amami/test-utils";

// Polyfill TextEncoder and TextDecoder for Node.js test environment
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

Object.defineProperties(global, {
  fetch: {
    value: (globalThis as unknown as { fetch?: typeof fetch }).fetch || vi.fn(),
    writable: true,
  },
  crypto: { value: webcrypto, writable: true },
});

beforeEach(() => mockLocalStorage());
