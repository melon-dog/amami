import { INVALID_SLH_DSA_SEED_ERROR } from "./errors";
import { encodePublicKey, encodeSecretKey } from "./keyCodec";
import { getScheme } from "./registry";
import {
  RESCUE_KEY_FORMAT_VERSION,
  RESCUE_KEY_SCHEME,
  deriveRescueKey,
} from "./rescueKey";

const SEED = new Uint8Array(32).fill(0x2a);

describe("Vienna rescue key", () => {
  it("uses the stateless tz6 SLH-DSA-SHA2-128s scheme", () => {
    expect(RESCUE_KEY_SCHEME).toBe("slh-dsa-sha2-128s");
    expect(RESCUE_KEY_FORMAT_VERSION).toBe(1);
    expect(getScheme(RESCUE_KEY_SCHEME).stateful).toBe(false);
  });

  it("derives a deterministic SLH-DSA key pair from a seed", () => {
    const first = deriveRescueKey({ seed: SEED });
    const second = deriveRescueKey({ seed: SEED });

    expect(first).toEqual(second);
    expect(first).toEqual(getScheme(RESCUE_KEY_SCHEME).keygen(SEED));
    expect(first.scheme).toBe(RESCUE_KEY_SCHEME);
    expect(encodePublicKey(RESCUE_KEY_SCHEME, first.publicKey)).toMatch(/^SLpk/);
    expect(
      encodeSecretKey(RESCUE_KEY_SCHEME, {
        sk: first.secretKey,
        pk: first.publicKey,
      })
    ).toMatch(/^SLsk/);
  });

  it("rejects seeds shorter than 32 bytes", () => {
    expect(() => deriveRescueKey({ seed: new Uint8Array(31) })).toThrow(
      INVALID_SLH_DSA_SEED_ERROR
    );
  });
});
