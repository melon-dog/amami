import { webcrypto } from "node:crypto";
import { TextDecoder, TextEncoder } from "node:util";

// Set up polyfills before any modules are loaded
Object.defineProperties(global, {
  crypto: { value: webcrypto, writable: true },
  TextDecoder: { value: TextDecoder, writable: true },
  TextEncoder: { value: TextEncoder, writable: true },
  fetch: {
    value: (globalThis as unknown as { fetch?: typeof fetch }).fetch || vi.fn(),
    writable: true,
  },
});
