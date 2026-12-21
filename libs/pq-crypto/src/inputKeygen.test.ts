import { mlDsa44KeygenFromSeed, slhDsaKeygenFromInputs } from "./inputKeygen";
import { encodePublicKey } from "./keyCodec";

const hex = (value: string) =>
  Uint8Array.from(value.match(/../g)!.map(byte => parseInt(byte, 16)));

describe("key generation from SLIP-27 inputs", () => {
  it("matches the TZIP rescue key example", () => {
    const { publicKey } = slhDsaKeygenFromInputs(
      hex("41136471e583fc2f9cdabf95f6c2e8ed"),
      hex("11560f72c86b5e5a4dbe8559c2360430"),
      hex("287ea2e7042bea995132f3dfa8af548f")
    );

    expect(encodePublicKey("slh-dsa-sha2-128s", publicKey)).toBe(
      "SLpk1ViUDAqHfntKMMDJxfaZ4jrWyiedrLTUtuYJFKBvpBqSTG684e"
    );
  });

  it("rejects SLH inputs of the wrong length", () => {
    expect(() =>
      slhDsaKeygenFromInputs(
        new Uint8Array(15),
        new Uint8Array(16),
        new Uint8Array(16)
      )
    ).toThrow("must be 16 bytes each");
  });

  it("derives deterministic ML-DSA-44 keys from a seed", () => {
    const seed = new Uint8Array(32).fill(3);

    expect(mlDsa44KeygenFromSeed(seed)).toEqual(mlDsa44KeygenFromSeed(seed));
    expect(mlDsa44KeygenFromSeed(seed).publicKey).toHaveLength(1312);
  });
});
