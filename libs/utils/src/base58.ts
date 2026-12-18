import { sha256 } from "@noble/hashes/sha2.js";
import { concatBytes } from "@noble/hashes/utils.js";

import { CustomError } from "./ErrorContext";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const ALPHABET_INDEX = new Map([...ALPHABET].map((char, index) => [char, index]));

const CHECKSUM_BYTES = 4;
const MULTIPART_SEPARATOR = ".";
export const MULTIPART_CHUNK_BYTES = 1024;
export const INVALID_BASE58_ERROR = "Invalid Base58Check encoding.";

type Bytes = Uint8Array;

const invalid = (): never => {
  throw new CustomError(INVALID_BASE58_ERROR);
};

const equalBytes = (left: Bytes, right: Bytes): boolean => {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index++) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
};

const tezosChecksum = (data: Bytes): Bytes => sha256(sha256(data)).slice(0, CHECKSUM_BYTES);

export const encodeBase58 = (bytes: Bytes): string => {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) {
    zeros++;
  }

  const digits: number[] = [];
  for (let index = zeros; index < bytes.length; index++) {
    let carry = bytes[index];
    for (let digitIndex = 0; digitIndex < digits.length; digitIndex++) {
      carry += digits[digitIndex] * 256;
      digits[digitIndex] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }

  let result = "1".repeat(zeros);
  for (let index = digits.length - 1; index >= 0; index--) {
    result += ALPHABET[digits[index]];
  }
  return result;
};

export const decodeBase58 = (value: string): Bytes => {
  let zeros = 0;
  while (zeros < value.length && value[zeros] === "1") {
    zeros++;
  }

  const bytes: number[] = [];
  for (let index = zeros; index < value.length; index++) {
    const digit = ALPHABET_INDEX.get(value[index]);
    if (digit === undefined) {
      return invalid();
    }
    let carry = digit;
    for (let byteIndex = 0; byteIndex < bytes.length; byteIndex++) {
      carry += bytes[byteIndex] * 58;
      bytes[byteIndex] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }

  const result = new Uint8Array(zeros + bytes.length);
  result.set(bytes.reverse(), zeros);
  return result;
};

const encodeChecked = (data: Bytes): string => encodeBase58(concatBytes(data, tezosChecksum(data)));

const decodeChecked = (value: string): Bytes => {
  const bytes = decodeBase58(value);
  if (bytes.length < CHECKSUM_BYTES) {
    return invalid();
  }
  const body = bytes.slice(0, bytes.length - CHECKSUM_BYTES);
  const checksum = bytes.slice(bytes.length - CHECKSUM_BYTES);
  if (!equalBytes(tezosChecksum(body), checksum)) {
    return invalid();
  }
  return body;
};

/** Base58Check with a raw Tezos prefix, as Octez `Base58.simple_encode`. */
export const encodeBase58Check = (prefix: Bytes, payload: Bytes): string =>
  encodeChecked(concatBytes(prefix, payload));

/** Decode Base58Check and strip the expected raw prefix. */
export const decodeBase58Check = (prefix: Bytes, value: string): Bytes => {
  const raw = decodeChecked(value);
  if (raw.length < prefix.length) {
    return invalid();
  }
  for (let index = 0; index < prefix.length; index++) {
    if (raw[index] !== prefix[index]) {
      return invalid();
    }
  }
  return raw.slice(prefix.length);
};

/**
 * Octez multipart Base58Check (used by `SLsig`): the whole value is checksummed,
 * split into 1024-byte chunks and each chunk is Base58Check-encoded and joined
 * with `.`.
 */
export const encodeMultipartBase58Check = (
  prefix: Bytes,
  payload: Bytes,
  chunkLength = MULTIPART_CHUNK_BYTES
): string => {
  const raw = concatBytes(prefix, payload);
  const data = concatBytes(raw, tezosChecksum(raw));
  const chunks: string[] = [];

  for (let offset = 0; offset < data.length; offset += chunkLength) {
    chunks.push(encodeChecked(data.subarray(offset, offset + chunkLength)));
  }
  return chunks.join(MULTIPART_SEPARATOR);
};

export const decodeMultipartBase58Check = (
  prefix: Bytes,
  value: string,
  payloadLength: number,
  chunkLength = MULTIPART_CHUNK_BYTES
): Bytes => {
  const total = prefix.length + payloadLength + CHECKSUM_BYTES;
  const expectedChunks = Math.ceil(total / chunkLength);
  const parts = value.split(MULTIPART_SEPARATOR);
  if (parts.length !== expectedChunks) {
    return invalid();
  }

  const data = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    const chunk = decodeChecked(part);
    const expectedSize = Math.min(chunkLength, total - offset);
    if (chunk.length !== expectedSize) {
      return invalid();
    }
    data.set(chunk, offset);
    offset += chunk.length;
  }

  const rawLength = prefix.length + payloadLength;
  const raw = data.subarray(0, rawLength);
  const checksum = data.subarray(rawLength);
  if (!equalBytes(tezosChecksum(raw), checksum)) {
    return invalid();
  }
  if (!equalBytes(raw.subarray(0, prefix.length), prefix)) {
    return invalid();
  }
  return raw.slice(prefix.length);
};
