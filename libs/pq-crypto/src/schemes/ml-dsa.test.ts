import { getScheme } from "../registry";

describe("ML-DSA-44 scheme (tz5)", () => {
  const scheme = getScheme("ml-dsa-44");
  const SEED = new Uint8Array(32).fill(7);

  it("exposes the FIPS 204 ML-DSA-44 lengths", () => {
    expect(scheme.family).toBe("lattice");
    expect(scheme.stateful).toBe(false);
    expect(scheme.lengths).toEqual({
      pk: 1312,
      sk: 2560,
      sig: 2420,
      seed: 32,
    });
  });

  it("generates deterministic key pairs from a seed", () => {
    const first = scheme.keygen(SEED);
    const second = scheme.keygen(SEED);
    const other = scheme.keygen(new Uint8Array(32).fill(8));

    expect(first.scheme).toBe("ml-dsa-44");
    expect(first.publicKey).toEqual(second.publicKey);
    expect(first.secretKey).toEqual(second.secretKey);
    expect(first.publicKey).not.toEqual(other.publicKey);
    expect(first.publicKey).toHaveLength(1312);
    expect(first.secretKey).toHaveLength(2560);
  });

  it("signs and verifies a message", () => {
    const { publicKey, secretKey } = scheme.keygen(SEED);
    const message = new TextEncoder().encode("amami post-quantum");

    const signature = scheme.sign(message, secretKey);

    expect(signature).toHaveLength(2420);
    expect(scheme.verify(signature, message, publicKey)).toBe(true);
    expect(scheme.verify(signature, new TextEncoder().encode("other"), publicKey)).toBe(false);
    expect(scheme.verify(signature, message, scheme.keygen(new Uint8Array(32)).publicKey)).toBe(
      false
    );
  });

  it("returns false for malformed signatures instead of throwing", () => {
    const { publicKey } = scheme.keygen(SEED);

    expect(scheme.verify(new Uint8Array(3), new Uint8Array(1), publicKey)).toBe(false);
  });
});
