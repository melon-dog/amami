import { bls12_381 } from "@noble/curves/bls12-381.js";
import { InMemorySigner } from "@taquito/signer";
import {
  BLS12_381_DST,
  POP_DST,
  PrefixV2,
  b58DecodeAndCheckPrefix,
  b58Encode,
  verifySignature,
} from "@taquito/utils";
import {
  ML_DSA_44_PACKED_SECRET_KEY_BYTES,
  type SchemeId,
  decodeSecretKey,
  signTezosMessage,
  unpackMldsa44SecretKey,
  verifyTezosMessage,
} from "@amami/pq-crypto";
import { CustomError } from "@amami/utils";

import {
  type Bytes,
  type ViennaKeyScheme,
  concatBytesList,
  decodePublicKeyRaw,
  decodeSignatureRaw,
  encodeSignatureRaw,
  publicKeyScheme,
} from "./codec";
import {
  assertViennaSignedOperationSize,
  assertViennaUnsignedOperationSize,
} from "./transaction";

export type SecretKeyInput = string | Bytes;

export type ViennaSignatureOptions = {
  watermark?: Bytes;
  /** BLS keyring proofs sign with the BLS POP ciphersuite DST. */
  blsPop?: boolean;
};

const bls = bls12_381.longSignatures;

export const isPqScheme = (scheme: ViennaKeyScheme): scheme is SchemeId =>
  scheme === "ml-dsa-44" || scheme === "slh-dsa-sha2-128s";

const assertLength = (bytes: Bytes, expected: number, name: string) => {
  if (bytes.length !== expected) {
    throw new CustomError(`Invalid ${name} length: expected ${expected}, got ${bytes.length}.`);
  }
};

const pqSecretKeyBytes = (scheme: SchemeId, secretKey: SecretKeyInput): Bytes => {
  if (typeof secretKey === "string") {
    return decodeSecretKey(scheme, secretKey).sk;
  }
  if (scheme === "ml-dsa-44" && secretKey.length === ML_DSA_44_PACKED_SECRET_KEY_BYTES) {
    return unpackMldsa44SecretKey(secretKey).sk;
  }
  return secretKey;
};

const classicSecretKeyString = (
  scheme: Exclude<ViennaKeyScheme, SchemeId>,
  secretKey: SecretKeyInput
): string => {
  if (typeof secretKey === "string") {
    switch (scheme) {
      case "ed25519":
        b58DecodeAndCheckPrefix(secretKey, [
          PrefixV2.Ed25519Seed,
          PrefixV2.Ed25519SecretKey,
        ]);
        return secretKey;
      case "secp256k1":
        b58DecodeAndCheckPrefix(secretKey, [PrefixV2.Secp256k1SecretKey]);
        return secretKey;
      case "p256":
        b58DecodeAndCheckPrefix(secretKey, [PrefixV2.P256SecretKey]);
        return secretKey;
      case "bls":
        b58DecodeAndCheckPrefix(secretKey, [PrefixV2.BLS12_381SecretKey]);
        return secretKey;
    }
  }
  switch (scheme) {
    case "ed25519":
      if (secretKey.length === 64) {
        return b58Encode(secretKey, PrefixV2.Ed25519SecretKey);
      }
      if (secretKey.length === 32) {
        return b58Encode(secretKey, PrefixV2.Ed25519Seed);
      }
      throw new CustomError("Ed25519 secret keys must be 32 or 64 bytes long.");
    case "secp256k1":
      assertLength(secretKey, 32, "secp256k1 secret key");
      return b58Encode(secretKey, PrefixV2.Secp256k1SecretKey);
    case "p256":
      assertLength(secretKey, 32, "p256 secret key");
      return b58Encode(secretKey, PrefixV2.P256SecretKey);
    case "bls":
      assertLength(secretKey, 32, "bls secret key");
      return b58Encode(secretKey, PrefixV2.BLS12_381SecretKey);
  }
};

const blsSecretScalar = (secretKey: SecretKeyInput): Bytes => {
  const payload =
    typeof secretKey === "string"
      ? b58DecodeAndCheckPrefix(secretKey, [PrefixV2.BLS12_381SecretKey])[0]
      : secretKey;
  assertLength(payload, 32, "bls secret key");
  // `BLsk` stores the scalar little-endian; noble expects big-endian bytes.
  return Uint8Array.from(payload).reverse();
};

const withWatermark = (message: Bytes, watermark?: Bytes): Bytes =>
  watermark ? concatBytesList([watermark, message]) : message;

/**
 * Signs arbitrary Vienna bytes with any accepted account scheme. The message is
 * what Octez signs: `Blake2b-256(watermark || message)` for Ed25519/EC/PQ,
 * `watermark || message` for BLS, and BLS POP over `message` for keyring proofs.
 */
export const signViennaBytes = async (
  scheme: ViennaKeyScheme,
  secretKey: SecretKeyInput,
  message: Bytes,
  options: ViennaSignatureOptions = {}
): Promise<Bytes> => {
  if (isPqScheme(scheme)) {
    return signTezosMessage(
      scheme,
      pqSecretKeyBytes(scheme, secretKey),
      message,
      options.watermark
    );
  }
  if (scheme === "bls") {
    const input = withWatermark(message, options.watermark);
    const point = bls.hash(input, options.blsPop ? POP_DST : BLS12_381_DST);
    return Uint8Array.from(bls.sign(point, blsSecretScalar(secretKey)).toBytes());
  }
  const signer = new InMemorySigner(classicSecretKeyString(scheme, secretKey));
  const result = await signer.sign(withWatermark(message, options.watermark));
  return decodeSignatureRaw(scheme, result.prefixSig);
};

/**
 * Proof of possession required when revealing a BLS manager key: a BLS POP
 * signature over the raw public key bytes.
 */
export const signBlsPossessionProof = async (
  publicKey: string,
  secretKey: SecretKeyInput
): Promise<string> => {
  if (publicKeyScheme(publicKey) !== "bls") {
    throw new CustomError("A reveal proof requires a BLS public key.");
  }
  const signature = await signViennaBytes(
    "bls",
    secretKey,
    decodePublicKeyRaw("bls", publicKey),
    { blsPop: true }
  );
  return encodeSignatureRaw("bls", signature);
};

/** Verifies raw signature bytes against a Vienna public key and message. */
export const verifyViennaSignature = (
  scheme: ViennaKeyScheme,
  publicKey: string,
  signature: Bytes,
  message: Bytes,
  options: ViennaSignatureOptions = {}
): boolean => {
  try {
    if (publicKeyScheme(publicKey) !== scheme) {
      return false;
    }
    if (isPqScheme(scheme)) {
      return verifyTezosMessage(
        scheme,
        signature,
        message,
        decodePublicKeyRaw(scheme, publicKey),
        options.watermark
      );
    }
    return verifySignature(
      message,
      publicKey,
      encodeSignatureRaw(scheme, signature),
      options.watermark,
      options.blsPop === true
    );
  } catch {
    return false;
  }
};


/** Encoded wire size of a signature envelope appended to an operation. */
export const signatureWireBytes = (scheme: ViennaKeyScheme): number => {
  switch (scheme) {
    case "ed25519":
    case "secp256k1":
    case "p256":
      return 64;
    case "bls":
      return 98;
    case "ml-dsa-44":
      return 2422;
    case "slh-dsa-sha2-128s":
      return 7858;
  }
};

/** Extra signature bytes over the 64-byte Ed25519 baseline for fee bumps. */
export const extraSignatureFeeBytes = (scheme: ViennaKeyScheme): number =>
  Math.max(0, signatureWireBytes(scheme) - 64);

/**
 * Additional bytes introduced by the `For_auth` envelope (tag/case, chain
 * hash, key name and signature-prefix layout) over a plain operation
 * signature. Names are encoded as UTF-8 bytes in the signature suffix.
 */
export const forAuthEnvelopeOverheadBytes = (
  scheme: ViennaKeyScheme,
  keyName: string
): number => {
  const classic = scheme === "ed25519" || scheme === "secp256k1" || scheme === "p256";
  return (classic ? 36 : 35) + new TextEncoder().encode(keyName).length;
};

export const namedSignatureFeeBytes = (
  scheme: ViennaKeyScheme,
  keyName: string
): number => extraSignatureFeeBytes(scheme) + forAuthEnvelopeOverheadBytes(scheme, keyName);

/** Exact bytes appended to an unsigned operation by a For_auth signature. */
export const namedOperationSignatureBytes = (
  scheme: ViennaKeyScheme,
  keyName: string
): number => namedSignatureFeeBytes(scheme, keyName) + 64;

/** Binary signature envelope for a plain (`Signature_alone`) manager operation. */
export const encodePlainOperationSignature = (
  scheme: ViennaKeyScheme,
  signature: Bytes
): Bytes => {
  switch (scheme) {
    case "ed25519":
    case "secp256k1":
    case "p256":
      assertLength(signature, 64, `${scheme} signature`);
      return signature;
    case "bls":
      assertLength(signature, 96, "bls signature");
      return concatBytesList([Uint8Array.of(0xff, 0x03), signature]);
    case "ml-dsa-44":
      assertLength(signature, 2420, "ml-dsa-44 signature");
      return concatBytesList([Uint8Array.of(0xff, 0x04), signature]);
    case "slh-dsa-sha2-128s":
      assertLength(signature, 7856, "slh-dsa-sha2-128s signature");
      return concatBytesList([Uint8Array.of(0xff, 0x05), signature]);
  }
};

const BLS_DUMMY_MESSAGE = new TextEncoder().encode("Amami dummy signature");

let dummyBlsSignature: Bytes | undefined;

/**
 * A valid BLS signature used as a placeholder: the node rejects encoded
 * signatures which are not valid curve points (unlike the other schemes).
 */
const getDummyBlsSignature = (): Bytes => {
  if (!dummyBlsSignature) {
    const scalar = new Uint8Array(32);
    scalar[31] = 1;
    const point = bls.hash(BLS_DUMMY_MESSAGE, BLS12_381_DST);
    dummyBlsSignature = Uint8Array.from(bls.sign(point, scalar).toBytes());
  }
  return dummyBlsSignature;
};

export const encodeDummySignature = (scheme: ViennaKeyScheme): string => {
  if (scheme === "bls") {
    return encodeSignatureRaw(scheme, getDummyBlsSignature());
  }
  const size = (() => {
    switch (scheme) {
      case "ed25519":
      case "secp256k1":
      case "p256":
        return 64;
      case "ml-dsa-44":
        return 2420;
      case "slh-dsa-sha2-128s":
        return 7856;
    }
  })();
  return encodeSignatureRaw(scheme, new Uint8Array(size));
};

export const signPlainOperation = async ({
  unsignedBytes,
  scheme,
  secretKey,
}: {
  unsignedBytes: Bytes;
  scheme: ViennaKeyScheme;
  secretKey: SecretKeyInput;
}) => {
  assertViennaUnsignedOperationSize(unsignedBytes, signatureWireBytes(scheme));
  const signature = await signViennaBytes(scheme, secretKey, unsignedBytes, {
    watermark: Uint8Array.of(0x03),
  });
  const signedOperationBytes = concatBytesList([
    unsignedBytes,
    encodePlainOperationSignature(scheme, signature),
  ]);
  assertViennaSignedOperationSize(signedOperationBytes);
  return {
    signature,
    signedOperationBytes,
  };
};
