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

// jsdom does not implement AnimationEvent. React falls back to the webkit-prefixed
// event name when it is missing, so `animationend` would never reach onAnimationEnd.
if (!("AnimationEvent" in globalThis)) {
  class MockAnimationEvent extends Event {
    animationName: string;
    elapsedTime: number;
    pseudoElement: string;

    constructor(type: string, params: AnimationEventInit = {}) {
      super(type, params);
      this.animationName = params.animationName ?? "";
      this.elapsedTime = params.elapsedTime ?? 0;
      this.pseudoElement = params.pseudoElement ?? "";
    }
  }

  Object.defineProperty(globalThis, "AnimationEvent", {
    value: MockAnimationEvent,
    writable: true,
    configurable: true,
  });
}
