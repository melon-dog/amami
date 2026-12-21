import { slip21DeriveKey } from "./slip21";

// Official SLIP-21 example: BIP-39 seed of "all all ... all" without passphrase.
const seed = Uint8Array.from(
  Buffer.from(
    "c76c4ac4f4e4a00d6b274d5c39c700bb4a7ddc04fbc6f78e85ca75007b5b495f74a9043eeb77bdd53aa6fc3a0e31462270316fa04b8c19114c8798706cd02ac8",
    "hex"
  )
);
const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");

describe("SLIP-21", () => {
  it("derives the official example keys", () => {
    expect(hex(slip21DeriveKey(seed, []))).toBe(
      "dbf12b44133eaab506a740f6565cc117228cbf1dd70635cfa8ddfdc9af734756"
    );
    expect(hex(slip21DeriveKey(seed, ["SLIP-0021"]))).toBe(
      "1d065e3ac1bbe5c7fad32cf2305f7d709dc070d672044a19e610c77cdf33de0d"
    );
    expect(
      hex(slip21DeriveKey(seed, ["SLIP-0021", "Master encryption key"]))
    ).toBe(
      "ea163130e35bbafdf5ddee97a17b39cef2be4b4f390180d65b54cf05c6a82fde"
    );
    expect(
      hex(slip21DeriveKey(seed, ["SLIP-0021", "Authentication key"]))
    ).toBe(
      "47194e938ab24cc82bfa25f6486ed54bebe79c40ae2a5a32ea6db294d81861a6"
    );
  });
});
