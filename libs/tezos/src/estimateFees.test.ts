import {
  DEFAULT_FEE_PER_BYTE_MUTEZ,
  ML_DSA_44_WIRE_SIGNATURE_BYTES,
  SLH_DSA_SHA2_128S_WIRE_SIGNATURE_BYTES,
  parseFeePerByteMutez,
  taquitoUnaccountedSignatureBytes,
} from "./estimateFees";

describe("post-quantum fee estimation helpers", () => {
  it("uses the protocol wire sizes for tz5 and tz6 signatures", () => {
    expect(ML_DSA_44_WIRE_SIGNATURE_BYTES).toBe(2422);
    expect(SLH_DSA_SHA2_128S_WIRE_SIGNATURE_BYTES).toBe(7858);
  });

  it("accounts for the tz6 signature bytes Taquito 25.2 misses", () => {
    expect(taquitoUnaccountedSignatureBytes("slh-dsa-sha2-128s")).toBe(7794);
    // Taquito already adds ff04 + 2420 for tz5, so no adjustment is needed.
    expect(taquitoUnaccountedSignatureBytes("ml-dsa-44")).toBe(0);
    for (const scheme of ["ed25519", "secp256k1", "p256", "bls", "bls48"] as const) {
      expect(taquitoUnaccountedSignatureBytes(scheme)).toBe(0);
    }
  });

  it("parses mempool/filter fee-per-byte ratios and falls back safely", () => {
    expect(parseFeePerByteMutez(["1000", "1"])).toBe(1);
    expect(parseFeePerByteMutez(["2500", "2"])).toBe(1.25);
    expect(parseFeePerByteMutez(["1000", "1", "extra"])).toBe(1);
    for (const invalid of [undefined, null, "1000", ["0", "1"], ["1000", "0"], ["x", "1"]]) {
      expect(parseFeePerByteMutez(invalid)).toBe(DEFAULT_FEE_PER_BYTE_MUTEZ);
    }
  });
});
