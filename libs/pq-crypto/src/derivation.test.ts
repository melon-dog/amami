import { PQ_DERIVATION_DOMAIN, deriveKeySeed } from "./derivation";
import { UNSUPPORTED_SCHEME_ERROR } from "./errors";
import { getScheme } from "./registry";
import { type SchemeId } from "./types";

const SEED = new Uint8Array(64).fill(1);

describe("provisional post-quantum key seed derivation", () => {
  it("is deterministic for the same seed, scheme and indices", () => {
    const first = deriveKeySeed({ seed: SEED, scheme: "ml-dsa-44", accountIndex: 2, keyIndex: 3 });
    const second = deriveKeySeed({
      seed: SEED,
      scheme: "ml-dsa-44",
      accountIndex: 2,
      keyIndex: 3,
    });

    expect(first).toEqual(second);
    expect(first).toHaveLength(32);
    expect(PQ_DERIVATION_DOMAIN).toBe("amami/pq/v1");
  });

  it("separates schemes, accounts and key indices", () => {
    const outputs = [
      deriveKeySeed({ seed: SEED, scheme: "ml-dsa-44" }),
      deriveKeySeed({ seed: SEED, scheme: "ml-dsa-44", accountIndex: 1 }),
      deriveKeySeed({ seed: SEED, scheme: "ml-dsa-44", keyIndex: 1 }),
      deriveKeySeed({ seed: SEED, scheme: "slh-dsa-sha2-128s" }),
      deriveKeySeed({ seed: new Uint8Array(64).fill(2), scheme: "ml-dsa-44" }),
    ];

    expect(new Set(outputs.map(output => Buffer.from(output).toString("hex"))).size).toBe(
      outputs.length
    );
  });

  it("feeds scheme keygen with a usable key pair", () => {
    const scheme = getScheme("ml-dsa-44");
    const keySeed = deriveKeySeed({ seed: SEED, scheme: "ml-dsa-44" });
    const { publicKey, secretKey } = scheme.keygen(keySeed);
    const signature = scheme.sign(new Uint8Array([42]), secretKey);

    expect(scheme.verify(signature, new Uint8Array([42]), publicKey)).toBe(true);
  });

  it("rejects empty seeds and unknown schemes", () => {
    expect(() => deriveKeySeed({ seed: new Uint8Array(0), scheme: "ml-dsa-44" })).toThrow(
      "empty seed"
    );
    expect(() =>
      deriveKeySeed({ seed: SEED, scheme: "faest-128f" as unknown as SchemeId })
    ).toThrow(UNSUPPORTED_SCHEME_ERROR);
  });
});
