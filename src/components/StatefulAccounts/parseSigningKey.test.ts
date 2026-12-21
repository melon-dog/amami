import {
  deriveRescueKey,
  encodePublicKey,
  encodeSecretKey,
} from "@amami/pq-crypto";

import { parseSigningKey } from "./parseSigningKey";

const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";

describe("parseSigningKey", () => {
  it("parses post-quantum keys", async () => {
    const pair = deriveRescueKey({ seed: new Uint8Array(32).fill(4) });
    const secretKey = encodeSecretKey("slh-dsa-sha2-128s", {
      sk: pair.secretKey,
      pk: pair.publicKey,
    });

    const parsed = await parseSigningKey("slh-dsa-sha2-128s", secretKey);

    expect(parsed.publicKey).toBe(
      encodePublicKey("slh-dsa-sha2-128s", pair.publicKey)
    );
    expect(parsed.secretKey).toBe(secretKey);
  });

  it("parses classic keys and checks the scheme", async () => {
    const parsed = await parseSigningKey("ed25519", ED_SECRET);

    expect(parsed.publicKey).toBe(ED_PUBLIC);
    await expect(parseSigningKey("bls", ED_SECRET)).rejects.toThrow(
      "does not match the bls scheme"
    );
  });

  it("rejects empty keys", async () => {
    await expect(parseSigningKey("ed25519", "  ")).rejects.toThrow(
      "Private key is required."
    );
  });
});
