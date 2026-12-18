import { blake2b } from "@noble/hashes/blake2.js";
import { concatBytes } from "@noble/hashes/utils.js";

import { INVALID_SLH_DSA_SEED_ERROR } from "../errors";
import { getScheme } from "../registry";

const SEED = new Uint8Array(32).fill(9);

// First NIST ACVP SLH-DSA-SHA2-128s keyGen vector, as used by Octez tests.
const ACVP_SECRET_KEY =
  "1010A04FBDBBE331EF54E52B4E58BCB00A7334AC5998AF386CD155D989D6246C50DB57E8F03F02B7C670E4611F07C8CF3C91E93CD3E8586312337465D64B2056";
const ACVP_PUBLIC_KEY =
  "50DB57E8F03F02B7C670E4611F07C8CF3C91E93CD3E8586312337465D64B2056";

const hexBytes = (hex: string): Uint8Array => new Uint8Array(Buffer.from(hex, "hex"));

describe("SLH-DSA-SHA2-128s scheme (tz6)", () => {
  const scheme = getScheme("slh-dsa-sha2-128s");

  it("exposes the FIPS 205 SLH-DSA-SHA2-128s lengths", () => {
    expect(scheme.family).toBe("hash");
    expect(scheme.stateful).toBe(false);
    expect(scheme.lengths).toEqual({
      pk: 32,
      sk: 64,
      sig: 7856,
      seed: 32,
    });
  });

  it("derives keys following Octez's seed derivation", () => {
    const first = scheme.keygen(SEED);
    const second = scheme.keygen(SEED);

    expect(first.scheme).toBe("slh-dsa-sha2-128s");
    expect(first.publicKey).toEqual(second.publicKey);
    expect(first.secretKey).toEqual(second.secretKey);
    expect(first.publicKey).toHaveLength(32);
    expect(first.secretKey).toHaveLength(64);
    // FIPS 205 secret key layout: SK.seed || SK.prf || PK.seed || PK.root.
    expect(first.secretKey.subarray(32)).toEqual(first.publicKey);
    expect(first.publicKey).not.toEqual(scheme.keygen(new Uint8Array(32).fill(8)).publicKey);
  });

  it("accepts seeds of at least 32 bytes and rejects shorter ones", () => {
    expect(() => scheme.keygen(new Uint8Array(31))).toThrow(INVALID_SLH_DSA_SEED_ERROR);
    expect(scheme.keygen(new Uint8Array(48).fill(1)).publicKey).toHaveLength(32);
  });

  it("signs the Blake2b digest of watermark || message and verifies with FIPS 205", () => {
    const message = new TextEncoder().encode("tezos");
    const watermark = Uint8Array.of(3);
    const digest = blake2b(concatBytes(watermark, message), { dkLen: 32 });
    const publicKey = hexBytes(ACVP_PUBLIC_KEY);
    const secretKey = hexBytes(ACVP_SECRET_KEY);

    const signature = scheme.sign(digest, secretKey);

    expect(signature).toHaveLength(7856);
    expect(scheme.verify(signature, digest, publicKey)).toBe(true);
    expect(scheme.verify(signature, concatBytes(watermark, message), publicKey)).toBe(false);
    expect(scheme.verify(signature, new TextEncoder().encode("other"), publicKey)).toBe(false);
  });

  it("returns false for malformed signatures instead of throwing", () => {
    const { publicKey } = scheme.keygen(SEED);

    expect(scheme.verify(new Uint8Array(3), new Uint8Array(1), publicKey)).toBe(false);
  });
});
