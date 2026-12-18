import { blake2b } from "@noble/hashes/blake2.js";
import { CustomError } from "@amami/utils";

import {
  type Bytes,
  type ViennaKeyScheme,
  bytesToHex,
  concatBytesList,
  decodeChainId,
  encodeOperationHash,
  encodeSignatureRaw,
} from "./codec";
import {
  type SecretKeyInput,
  encodeDummySignature,
  namedOperationSignatureBytes,
  signViennaBytes,
  verifyViennaSignature,
} from "./signing";
import {
  assertViennaSignedOperationSize,
  assertViennaUnsignedOperationSize,
} from "./transaction";

export const FOR_AUTH_PREFIX_TAG = 0xfe;
export const FOR_AUTH_KEYRING_CASE = 0x00;
export const GENERIC_OPERATION_WATERMARK = Uint8Array.of(0x03);
export const FOR_AUTH_SIGNATURE_PREFIX_PRESENT = 0xff;

const uint32BE = (value: number): Bytes =>
  Uint8Array.of(
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff
  );

const utf8 = (value: string): Bytes => new TextEncoder().encode(value);

export type ForAuthSuffixParams = {
  chainId: string;
  authenticatorHash: Bytes;
  keyName: string;
};

/**
 * Bytes appended to the unsigned operation for a named-key signature:
 * `fe 00 || chain_id(4) || authenticator_hash(32) || uint32be(name_len) || name`.
 */
export const forAuthSignedSuffix = ({
  chainId,
  authenticatorHash,
  keyName,
}: ForAuthSuffixParams): Bytes => {
  if (authenticatorHash.length !== 32) {
    throw new CustomError("Authenticator hash must be 32 bytes long.");
  }
  const name = utf8(keyName);
  return concatBytesList([
    Uint8Array.of(FOR_AUTH_PREFIX_TAG, FOR_AUTH_KEYRING_CASE),
    decodeChainId(chainId),
    authenticatorHash,
    uint32BE(name.length),
    name,
  ]);
};

export const forAuthSigningBytes = (
  unsignedBytes: Bytes,
  params: ForAuthSuffixParams
): Bytes => concatBytesList([unsignedBytes, forAuthSignedSuffix(params)]);

const signaturePrefixEncoding = (
  scheme: ViennaKeyScheme,
  signature: Bytes
): Bytes => {
  switch (scheme) {
    case "ed25519":
    case "secp256k1":
    case "p256":
      if (signature.length !== 64) {
        throw new CustomError(`Invalid ${scheme} signature length.`);
      }
      return Uint8Array.of(0);
    case "bls":
      if (signature.length !== 96) {
        throw new CustomError("Invalid bls signature length.");
      }
      return concatBytesList([Uint8Array.of(0xff, 0x03), signature.subarray(0, 32)]);
    case "ml-dsa-44":
      if (signature.length !== 2420) {
        throw new CustomError("Invalid ml-dsa-44 signature length.");
      }
      return concatBytesList([Uint8Array.of(0xff, 0x04), signature.subarray(0, 2356)]);
    case "slh-dsa-sha2-128s":
      if (signature.length !== 7856) {
        throw new CustomError("Invalid slh-dsa-sha2-128s signature length.");
      }
      return concatBytesList([Uint8Array.of(0xff, 0x05), signature.subarray(0, 7792)]);
  }
};

const signatureSuffix = (signature: Bytes): Bytes => signature.slice(-64);

export type BuildForAuthOperationParams = ForAuthSuffixParams & {
  unsignedBytes: Bytes;
  scheme: ViennaKeyScheme;
  signature: Bytes;
};

/**
 * Serializes a named-key signed operation. The binary signature envelope is
 * `fe 00 || authenticator_hash || uint8(name_len) || name || signature_prefix`
 * followed by the last 64 bytes of the signature.
 */
export const buildForAuthSignedOperation = ({
  unsignedBytes,
  chainId,
  authenticatorHash,
  keyName,
  scheme,
  signature,
}: BuildForAuthOperationParams): Bytes => {
  if (authenticatorHash.length !== 32) {
    throw new CustomError("Authenticator hash must be 32 bytes long.");
  }
  const name = utf8(keyName);
  if (name.length > 255) {
    throw new CustomError("Key name is too long for a named-key signature.");
  }
  if (decodeChainId(chainId).length !== 4) {
    throw new CustomError("Invalid chain id.");
  }
  const prefixEntry = concatBytesList([
    Uint8Array.of(FOR_AUTH_PREFIX_TAG, FOR_AUTH_KEYRING_CASE),
    authenticatorHash,
    Uint8Array.of(name.length),
    name,
    signaturePrefixEncoding(scheme, signature),
  ]);
  return concatBytesList([unsignedBytes, prefixEntry, signatureSuffix(signature)]);
};

export const operationHashFromSignedBytes = (signedOperationBytes: Bytes): string =>
  encodeOperationHash(blake2b(signedOperationBytes, { dkLen: 32 }));

export type ForAuthSignatureJson = {
  authenticator_hash: string;
  key_name: string;
  signature: string;
};

export const forAuthSignatureJson = ({
  scheme,
  signature,
  authenticatorHash,
  keyName,
}: {
  scheme: ViennaKeyScheme;
  signature: Bytes;
  authenticatorHash: Bytes;
  keyName: string;
}): ForAuthSignatureJson => ({
  authenticator_hash: bytesToHex(authenticatorHash),
  key_name: keyName,
  signature: encodeSignatureRaw(scheme, signature),
});

/**
 * Dummy named-key signature accepted by simulation RPCs, which retain
 * signatures without verifying them but require the current authenticator hash
 * and key name for stateful accounts.
 */
export const dummyForAuthSignatureJson = ({
  scheme,
  authenticatorHash,
  keyName,
}: {
  scheme: ViennaKeyScheme;
  authenticatorHash: Bytes;
  keyName: string;
}): ForAuthSignatureJson => ({
  authenticator_hash: bytesToHex(authenticatorHash),
  key_name: keyName,
  signature: encodeDummySignature(scheme),
});

export type SignForAuthOperationParams = ForAuthSuffixParams & {
  unsignedBytes: Bytes;
  scheme: ViennaKeyScheme;
  secretKey: SecretKeyInput;
};

export type SignedForAuthOperation = {
  signature: Bytes;
  signedBytes: Bytes;
  signedOperationBytes: Bytes;
  operationHash: string;
};

export const signForAuthOperation = async ({
  unsignedBytes,
  chainId,
  authenticatorHash,
  keyName,
  scheme,
  secretKey,
}: SignForAuthOperationParams): Promise<SignedForAuthOperation> => {
  assertViennaUnsignedOperationSize(
    unsignedBytes,
    namedOperationSignatureBytes(scheme, keyName)
  );
  const signedBytes = forAuthSigningBytes(unsignedBytes, {
    chainId,
    authenticatorHash,
    keyName,
  });
  const signature = await signViennaBytes(scheme, secretKey, signedBytes, {
    watermark: GENERIC_OPERATION_WATERMARK,
  });
  const signedOperationBytes = buildForAuthSignedOperation({
    unsignedBytes,
    chainId,
    authenticatorHash,
    keyName,
    scheme,
    signature,
  });
  assertViennaSignedOperationSize(signedOperationBytes);
  return {
    signature,
    signedBytes,
    signedOperationBytes,
    operationHash: operationHashFromSignedBytes(signedOperationBytes),
  };
};

export type VerifyForAuthSignatureParams = ForAuthSuffixParams & {
  unsignedBytes: Bytes;
  scheme: ViennaKeyScheme;
  publicKey: string;
  signature: Bytes;
};

export const verifyForAuthSignature = ({
  unsignedBytes,
  chainId,
  authenticatorHash,
  keyName,
  scheme,
  publicKey,
  signature,
}: VerifyForAuthSignatureParams): boolean => {
  const signedBytes = forAuthSigningBytes(unsignedBytes, {
    chainId,
    authenticatorHash,
    keyName,
  });
  return verifyViennaSignature(scheme, publicKey, signature, signedBytes, {
    watermark: GENERIC_OPERATION_WATERMARK,
  });
};
