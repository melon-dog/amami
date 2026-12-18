import {
  CustomError,
  decodeBase58Check,
  encodeBase58Check,
} from "@amami/utils";

import {
  type SchemeId,
  decodeSignature as decodePqSignature,
  encodeSignature as encodePqSignature,
} from "@amami/pq-crypto";

export type Bytes = Uint8Array;

export type ViennaKeyScheme =
  | "ed25519"
  | "secp256k1"
  | "p256"
  | "bls"
  | SchemeId;

export const BLOCK_HASH_PREFIX = Uint8Array.of(0x01, 0x34);
export const OPERATION_HASH_PREFIX = Uint8Array.of(0x05, 0x74);
export const CHAIN_ID_PREFIX = Uint8Array.of(0x57, 0x52, 0x00);
export const SCRIPT_EXPR_HASH_PREFIX = Uint8Array.of(0x0d, 0x2c, 0x40, 0x1b);
export const TZA_HASH_PREFIX = Uint8Array.of(0x06, 0xa1, 0xf1);
export const CONTRACT_HASH_PREFIX = Uint8Array.of(0x02, 0x5a, 0x79);

type KeySchemeInfo = {
  tag: number;
  keyPrefix: Bytes;
  signaturePrefix: Bytes;
  signatureBytes: number;
  keyTextPrefix: string;
};

const KEY_SCHEME_INFO: Record<ViennaKeyScheme, KeySchemeInfo> = {
  ed25519: {
    tag: 0,
    keyPrefix: Uint8Array.of(13, 15, 37, 217),
    signaturePrefix: Uint8Array.of(9, 245, 205, 134, 18),
    signatureBytes: 64,
    keyTextPrefix: "edpk",
  },
  secp256k1: {
    tag: 1,
    keyPrefix: Uint8Array.of(3, 254, 226, 86),
    signaturePrefix: Uint8Array.of(13, 115, 101, 19, 63),
    signatureBytes: 64,
    keyTextPrefix: "sppk",
  },
  p256: {
    tag: 2,
    keyPrefix: Uint8Array.of(3, 178, 139, 127),
    signaturePrefix: Uint8Array.of(54, 240, 44, 52),
    signatureBytes: 64,
    keyTextPrefix: "p2pk",
  },
  bls: {
    tag: 3,
    keyPrefix: Uint8Array.of(6, 149, 135, 204),
    signaturePrefix: Uint8Array.of(40, 171, 64, 207),
    signatureBytes: 96,
    keyTextPrefix: "BLpk",
  },
  "ml-dsa-44": {
    tag: 4,
    keyPrefix: Uint8Array.of(13, 7, 237, 67),
    signaturePrefix: Uint8Array.of(1, 156, 45, 210, 3),
    signatureBytes: 2420,
    keyTextPrefix: "mdpk",
  },
  "slh-dsa-sha2-128s": {
    tag: 5,
    keyPrefix: Uint8Array.of(8, 203, 35, 64),
    signaturePrefix: Uint8Array.of(2, 239, 24, 75, 137),
    signatureBytes: 7856,
    keyTextPrefix: "SLpk",
  },
};

const ADDRESS_INFO: Array<{ textPrefix: string; prefix: Bytes; tag: number }> = [
  { textPrefix: "tz1", prefix: Uint8Array.of(6, 161, 159), tag: 0 },
  { textPrefix: "tz2", prefix: Uint8Array.of(6, 161, 161), tag: 1 },
  { textPrefix: "tz3", prefix: Uint8Array.of(6, 161, 164), tag: 2 },
  { textPrefix: "tz4", prefix: Uint8Array.of(6, 161, 166), tag: 3 },
  { textPrefix: "tz5", prefix: Uint8Array.of(6, 161, 169), tag: 4 },
  { textPrefix: "tz6", prefix: Uint8Array.of(6, 161, 171), tag: 5 },
  { textPrefix: "tz7", prefix: Uint8Array.of(6, 161, 174), tag: 7 },
  { textPrefix: "tza", prefix: TZA_HASH_PREFIX, tag: 255 },
];

export const bytesToHex = (bytes: Bytes): string =>
  Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");

export const hexToBytes = (hex: string): Bytes => {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) {
    throw new CustomError("Invalid hexadecimal string.");
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
};

export const concatBytesList = (parts: Bytes[]): Bytes => {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
};

export const publicKeyScheme = (publicKey: string): ViennaKeyScheme => {
  const entry = Object.entries(KEY_SCHEME_INFO).find(([, info]) =>
    publicKey.startsWith(info.keyTextPrefix)
  );
  if (!entry) {
    throw new CustomError(`Unsupported public key prefix: ${publicKey.slice(0, 4)}`);
  }
  return entry[0] as ViennaKeyScheme;
};

export const decodePublicKeyRaw = (scheme: ViennaKeyScheme, publicKey: string): Bytes =>
  decodeBase58Check(KEY_SCHEME_INFO[scheme].keyPrefix, publicKey);

/** Binary `Signature.Public_key` encoding: scheme tag followed by the public key bytes. */
export const encodePublicKeyBytes = (publicKey: string): Bytes => {
  const scheme = publicKeyScheme(publicKey);
  const raw = decodePublicKeyRaw(scheme, publicKey);
  const result = new Uint8Array(raw.length + 1);
  result[0] = KEY_SCHEME_INFO[scheme].tag;
  result.set(raw, 1);
  return result;
};

export const decodeSignatureRaw = (scheme: ViennaKeyScheme, signature: string): Bytes => {
  if (scheme === "ml-dsa-44" || scheme === "slh-dsa-sha2-128s") {
    return decodePqSignature(scheme, signature);
  }
  const info = KEY_SCHEME_INFO[scheme];
  const bytes = decodeBase58Check(info.signaturePrefix, signature);
  if (bytes.length !== info.signatureBytes) {
    throw new CustomError(`Invalid ${scheme} signature length.`);
  }
  return bytes;
};

export const encodeSignatureRaw = (scheme: ViennaKeyScheme, signature: Bytes): string => {
  if (scheme === "ml-dsa-44" || scheme === "slh-dsa-sha2-128s") {
    return encodePqSignature(scheme, signature);
  }
  const info = KEY_SCHEME_INFO[scheme];
  if (signature.length !== info.signatureBytes) {
    throw new CustomError(`Invalid ${scheme} signature length.`);
  }
  return encodeBase58Check(info.signaturePrefix, signature);
};

/** Binary `Signature.Public_key_hash`/`Account_hash` encoding (tag + 20-byte hash). */
export const encodeAccountHashBytes = (address: string): Bytes => {
  const info = ADDRESS_INFO.find(entry => address.startsWith(entry.textPrefix));
  if (!info) {
    throw new CustomError(`Unsupported account address prefix: ${address.slice(0, 3)}`);
  }
  const hash = decodeBase58Check(info.prefix, address);
  if (hash.length !== 20) {
    throw new CustomError(`Invalid account address: ${address}`);
  }
  const result = new Uint8Array(21);
  result[0] = info.tag;
  result.set(hash, 1);
  return result;
};

export const decodeAccountHashBytes = (bytes: Bytes): string => {
  if (bytes.length !== 21) {
    throw new CustomError("Account hash encoding must be 21 bytes long.");
  }
  const info = ADDRESS_INFO.find(entry => entry.tag === bytes[0]);
  if (!info) {
    throw new CustomError(`Unsupported account hash tag: ${bytes[0]}`);
  }
  return encodeBase58Check(info.prefix, bytes.slice(1));
};

export const decodeChainId = (chainId: string): Bytes => {
  const bytes = decodeBase58Check(CHAIN_ID_PREFIX, chainId);
  if (bytes.length !== 4) {
    throw new CustomError(`Invalid chain id: ${chainId}`);
  }
  return bytes;
};

export const decodeBlockHash = (branch: string): Bytes => {
  const bytes = decodeBase58Check(BLOCK_HASH_PREFIX, branch);
  if (bytes.length !== 32) {
    throw new CustomError(`Invalid block hash: ${branch}`);
  }
  return bytes;
};

export const encodeOperationHash = (hash: Bytes): string =>
  encodeBase58Check(OPERATION_HASH_PREFIX, hash);

export const decodeScriptExprHash = (exprHash: string): Bytes => {
  const bytes = decodeBase58Check(SCRIPT_EXPR_HASH_PREFIX, exprHash);
  if (bytes.length !== 32) {
    throw new CustomError(`Invalid script expression hash: ${exprHash}`);
  }
  return bytes;
};

export const encodeScriptExprHash = (hash: Bytes): string => {
  if (hash.length !== 32) {
    throw new CustomError("Script expression hashes are 32 bytes long.");
  }
  return encodeBase58Check(SCRIPT_EXPR_HASH_PREFIX, hash);
};

export const decodeContractHash = (address: string): Bytes => {
  const bytes = decodeBase58Check(CONTRACT_HASH_PREFIX, address);
  if (bytes.length !== 20) {
    throw new CustomError(`Invalid originated contract address: ${address}`);
  }
  return bytes;
};
