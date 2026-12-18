import { webcrypto } from "node:crypto";
import { TextDecoder, TextEncoder } from "node:util";

Object.defineProperties(global, {
  crypto: { value: webcrypto, writable: true },
  TextDecoder: { value: TextDecoder, writable: true },
  TextEncoder: { value: TextEncoder, writable: true },
});

// `vi.stubGlobal` keeps the real fetch restorable with `vi.unstubAllGlobals()`
// for the opt-in Vienna testnet integration test.
vi.stubGlobal("fetch", vi.fn());
