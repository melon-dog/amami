// Global setup that runs before any imports
import { webcrypto } from "node:crypto";
import { TextDecoder, TextEncoder } from "node:util";

// Set up TextEncoder/TextDecoder globally before any modules are imported
Object.defineProperties(global, {
  crypto: { value: webcrypto, writable: true },
  TextDecoder: { value: TextDecoder, writable: true },
  TextEncoder: { value: TextEncoder, writable: true },
  fetch: {
    value: (globalThis as unknown as { fetch?: typeof fetch }).fetch || vi.fn(),
    writable: true,
  },
});
