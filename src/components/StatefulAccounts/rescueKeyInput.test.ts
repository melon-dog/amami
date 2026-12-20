import {
  deriveRescueKey,
  encodePublicKey,
  encodeSecretKey,
} from "@amami/pq-crypto";

import { parseRescueSecretKey } from "./rescueKeyInput";

const pair = deriveRescueKey({ seed: new Uint8Array(32).fill(7) });
const secretKey = encodeSecretKey("slh-dsa-sha2-128s", {
  sk: pair.secretKey,
  pk: pair.publicKey,
});
const publicKey = encodePublicKey("slh-dsa-sha2-128s", pair.publicKey);

describe("parseRescueSecretKey", () => {
  it("derives the public key of an SLH-DSA secret key", () => {
    expect(parseRescueSecretKey(`  ${secretKey}  `)).toEqual({
      name: "rescue_key",
      scheme: "slh-dsa-sha2-128s",
      publicKey,
      secretKey,
    });
  });

  it("rejects keys of another scheme", () => {
    expect(() => parseRescueSecretKey("edsk3QoqBuvdamxouPhin7swCvkQ")).toThrow(
      "The rescue key must be an SLH-DSA-SHA2-128s secret key"
    );
  });

  it("rejects corrupted keys", () => {
    const corrupted = `${secretKey.slice(0, -4)}aaaa`;

    expect(() => parseRescueSecretKey(corrupted)).toThrow(/Invalid rescue key/);
  });
});
