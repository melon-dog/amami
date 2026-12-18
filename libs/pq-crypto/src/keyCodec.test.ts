import { blake2b } from "@noble/hashes/blake2.js";
import {
  PrefixV2,
  ValidationResult,
  b58Encode,
  getPkhfromPk,
  validateAddress,
} from "@taquito/utils";

import { decodeBase58Check } from "@amami/utils";

import { CODEC_UNSUPPORTED_SCHEME_ERROR, INVALID_LENGTH_ERROR } from "./errors";
import {
  ML_DSA_44_PACKED_SECRET_KEY_BYTES,
  SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES,
  decodePublicKey,
  decodeSecretKey,
  decodeSignature,
  encodePublicKey,
  encodeSecretKey,
  encodeSignature,
  packMldsa44SecretKey,
  pkhFromPublicKey,
  unpackMldsa44SecretKey,
} from "./keyCodec";
import { getScheme } from "./registry";
import { type SchemeId } from "./types";

const mldsaKeys = getScheme("ml-dsa-44").keygen(new Uint8Array(32).fill(3));

const corrupted = (value: string): string => {
  const index = value.length - 1;
  const replacement = value[index] === "a" ? "b" : "a";
  return `${value.slice(0, index)}${replacement}`;
};

describe("Tezos post-quantum key codec", () => {
  it("packs and unpacks mdsk as sk || pk", () => {
    const { publicKey, secretKey } = mldsaKeys;
    const packed = packMldsa44SecretKey(secretKey, publicKey);

    expect(packed).toHaveLength(ML_DSA_44_PACKED_SECRET_KEY_BYTES);
    expect(packed.slice(0, 2560)).toEqual(secretKey);
    expect(packed.slice(2560)).toEqual(publicKey);
    expect(unpackMldsa44SecretKey(packed)).toEqual({ sk: secretKey, pk: publicKey });
  });

  it("round-trips mdpk, mdsk and mdsig matching Taquito encodings", () => {
    const scheme = getScheme("ml-dsa-44");
    const { publicKey, secretKey } = mldsaKeys;

    const mdpk = encodePublicKey("ml-dsa-44", publicKey);
    expect(mdpk).toBe(b58Encode(publicKey, PrefixV2.MLDSA44PublicKey));
    expect(mdpk.startsWith("mdpk")).toBe(true);
    expect(decodePublicKey("ml-dsa-44", mdpk)).toEqual(publicKey);

    const mdsk = encodeSecretKey("ml-dsa-44", { sk: secretKey, pk: publicKey });
    const packed = packMldsa44SecretKey(secretKey, publicKey);
    expect(mdsk).toBe(b58Encode(packed, PrefixV2.MLDSA44SecretKey));
    expect(mdsk.startsWith("mdsk")).toBe(true);
    expect(decodeSecretKey("ml-dsa-44", mdsk)).toEqual({ sk: secretKey, pk: publicKey });

    const signature = scheme.sign(new Uint8Array([1, 2, 3]), secretKey);
    const mdsig = encodeSignature("ml-dsa-44", signature);
    expect(mdsig).toBe(b58Encode(signature, PrefixV2.MLDSA44Signature));
    expect(decodeSignature("ml-dsa-44", mdsig)).toEqual(signature);
  });

  it("derives a valid tz5 address from mdpk", () => {
    const mdpk = encodePublicKey("ml-dsa-44", mldsaKeys.publicKey);
    const pkh = pkhFromPublicKey("ml-dsa-44", mdpk);

    expect(pkh).toBe(getPkhfromPk(mdpk));
    expect(pkh.startsWith("tz5")).toBe(true);
    expect(validateAddress(pkh)).toBe(ValidationResult.VALID);
  });

  it("round-trips SLpk, SLsk and multipart SLsig values", () => {
    const scheme = getScheme("slh-dsa-sha2-128s");
    const keys = scheme.keygen(new Uint8Array(32).fill(4));

    const slpk = encodePublicKey("slh-dsa-sha2-128s", keys.publicKey);
    expect(slpk.startsWith("SLpk")).toBe(true);
    expect(slpk).toHaveLength(54);
    expect(decodePublicKey("slh-dsa-sha2-128s", slpk)).toEqual(keys.publicKey);

    const slsk = encodeSecretKey("slh-dsa-sha2-128s", {
      sk: keys.secretKey,
      pk: keys.publicKey,
    });
    expect(slsk.startsWith("SLsk")).toBe(true);
    expect(slsk).toHaveLength(97);
    expect(decodeSecretKey("slh-dsa-sha2-128s", slsk)).toEqual({
      sk: keys.secretKey,
      pk: keys.publicKey,
    });

    const signature = new Uint8Array(7856).fill(5);
    const slsig = encodeSignature("slh-dsa-sha2-128s", signature);
    expect(slsig.startsWith("SLsig")).toBe(true);
    expect(slsig.split(".")).toHaveLength(8);
    expect(decodeSignature("slh-dsa-sha2-128s", slsig)).toEqual(signature);
  });

  it("derives a tz6 address from SLpk with Blake2B-20", () => {
    const keys = getScheme("slh-dsa-sha2-128s").keygen(new Uint8Array(32).fill(6));
    const slpk = encodePublicKey("slh-dsa-sha2-128s", keys.publicKey);
    const pkh = pkhFromPublicKey("slh-dsa-sha2-128s", slpk);

    expect(pkh.startsWith("tz6")).toBe(true);
    expect(pkh).toHaveLength(36);
    expect(decodeBase58Check(Uint8Array.of(0x06, 0xa1, 0xab), pkh)).toEqual(
      blake2b(keys.publicKey, { dkLen: 20 })
    );
  });

  it("rejects wrong lengths, mismatched keys and corrupted checksums", () => {
    expect(() => encodePublicKey("ml-dsa-44", new Uint8Array(10))).toThrow(INVALID_LENGTH_ERROR);
    expect(() => encodeSignature("ml-dsa-44", new Uint8Array(10))).toThrow(INVALID_LENGTH_ERROR);
    expect(() => packMldsa44SecretKey(new Uint8Array(10), new Uint8Array(1312))).toThrow(
      INVALID_LENGTH_ERROR
    );
    expect(() => unpackMldsa44SecretKey(new Uint8Array(10))).toThrow(INVALID_LENGTH_ERROR);
    expect(() =>
      encodePublicKey("slh-dsa-sha2-128s", new Uint8Array(SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES - 1))
    ).toThrow(INVALID_LENGTH_ERROR);

    const slhKeys = getScheme("slh-dsa-sha2-128s").keygen(new Uint8Array(32).fill(4));
    expect(() =>
      encodeSecretKey("slh-dsa-sha2-128s", {
        sk: slhKeys.secretKey,
        pk: new Uint8Array(SLH_DSA_SHA2_128S_PUBLIC_KEY_BYTES),
      })
    ).toThrow("public key does not match");

    const mdpk = encodePublicKey("ml-dsa-44", mldsaKeys.publicKey);
    expect(() => decodePublicKey("ml-dsa-44", corrupted(mdpk))).toThrow("Invalid Base58Check encoding.");
  });

  it("rejects schemes without a Tezos codec", () => {
    const unknown = "faest-128f" as unknown as SchemeId;
    expect(() => encodePublicKey(unknown, new Uint8Array(32))).toThrow(
      CODEC_UNSUPPORTED_SCHEME_ERROR
    );
    expect(() => decodeSignature(unknown, "SLsig")).toThrow(CODEC_UNSUPPORTED_SCHEME_ERROR);
  });
});
