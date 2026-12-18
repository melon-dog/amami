import { getScheme } from "./registry";
import {
  signTezosMessage,
  tezosSigningDigest,
  verifyTezosMessage,
} from "./tezosSignature";

const SEED = new Uint8Array(32).fill(0x11);
const MESSAGE = new TextEncoder().encode("tezos post-quantum test vector");
const WATERMARK = Uint8Array.of(3);

describe("Tezos post-quantum message signing", () => {
  it.each([
    ["ml-dsa-44", 2420],
    ["slh-dsa-sha2-128s", 7856],
  ] as const)("signs Blake2b-256(watermark || message) with %s", (schemeId, sigLength) => {
    const scheme = getScheme(schemeId);
    const { publicKey, secretKey } = scheme.keygen(SEED);

    const digest = tezosSigningDigest(MESSAGE, WATERMARK);
    const signature = signTezosMessage(schemeId, secretKey, MESSAGE, WATERMARK);

    expect(digest).toHaveLength(32);
    expect(signature).toHaveLength(sigLength);
    expect(scheme.verify(signature, digest, publicKey)).toBe(true);
    expect(verifyTezosMessage(schemeId, signature, MESSAGE, publicKey, WATERMARK)).toBe(true);
    expect(verifyTezosMessage(schemeId, signature, MESSAGE, publicKey)).toBe(false);
  });
});
