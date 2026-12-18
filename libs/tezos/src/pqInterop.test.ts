import { blake2b } from "@noble/hashes/blake2.js";
import { concatBytes } from "@noble/hashes/utils.js";
import { InMemorySigner } from "@taquito/signer";

import {
  decodeSignature,
  encodePublicKey,
  encodeSecretKey,
  getScheme,
  pkhFromPublicKey,
} from "@amami/pq-crypto";

const ML_DSA_44 = "ml-dsa-44" as const;
const scheme = getScheme(ML_DSA_44);
const keys = scheme.keygen(new Uint8Array(scheme.lengths.seed).fill(11));
const mdpk = encodePublicKey(ML_DSA_44, keys.publicKey);
const mdsk = encodeSecretKey(ML_DSA_44, { sk: keys.secretKey, pk: keys.publicKey });

describe("ML-DSA-44 interop with Taquito", () => {
  it("Taquito accepts our packed mdsk and derives the same tz5 account", async () => {
    const signer = new InMemorySigner(mdsk);

    expect(mdsk.startsWith("mdsk")).toBe(true);
    expect(await signer.publicKey()).toBe(mdpk);
    expect(await signer.publicKeyHash()).toBe(pkhFromPublicKey(ML_DSA_44, mdpk));
    expect(await signer.secretKey()).toBe(mdsk);
  });

  it("Taquito signatures use ff04 + mdsig and verify over the Blake2b-256 preimage", async () => {
    const signer = new InMemorySigner(mdsk);
    const message = new Uint8Array([0xde, 0xad, 0xbe, 0xef]);
    const watermark = new Uint8Array([3]);

    const signed = await signer.sign(message, watermark);
    const signatureBytes = decodeSignature(ML_DSA_44, signed.sig);
    const preimage = blake2b(concatBytes(watermark, message), { dkLen: 32 });

    expect(signed.sig).toBe(signed.prefixSig);
    expect(signed.sig.startsWith("mdsig")).toBe(true);
    expect(signed.sbytes.endsWith(`ff04${Buffer.from(signatureBytes).toString("hex")}`)).toBe(
      true
    );
    expect(scheme.verify(signatureBytes, preimage, keys.publicKey)).toBe(true);
    expect(scheme.verify(signatureBytes, message, keys.publicKey)).toBe(false);
  });
});
