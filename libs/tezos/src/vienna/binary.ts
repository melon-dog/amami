import { type MichelsonValue, valueEncoder } from "@taquito/local-forging";
import { CustomError } from "@amami/utils";

import {
  type Bytes,
  concatBytesList,
  decodeContractHash,
  encodeAccountHashBytes,
  hexToBytes,
} from "./codec";

export const encodeZarith = (value: string | number | bigint): Bytes => {
  let remaining = BigInt(value);
  if (remaining < 0n) {
    throw new CustomError("Negative zarith values are not supported.");
  }
  const bytes: number[] = [];
  do {
    let byte = Number(remaining & 0x7fn);
    remaining >>= 7n;
    if (remaining > 0n) {
      byte |= 0x80;
    }
    bytes.push(byte);
  } while (remaining > 0n);
  return Uint8Array.from(bytes);
};

export const uint32BE = (value: number): Bytes =>
  Uint8Array.of(
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff
  );

export const encodeLazyExpr = (value: MichelsonValue): Bytes => {
  const encoded = hexToBytes(valueEncoder(value));
  return concatBytesList([uint32BE(encoded.length), encoded]);
};

export const encodeBoundedBytes = (bytes: Bytes, maxLength: number): Bytes => {
  if (bytes.length > maxLength) {
    throw new CustomError(
      `Byte string must be at most ${maxLength} bytes long (got ${bytes.length}).`
    );
  }
  return concatBytesList([Uint8Array.of(bytes.length), bytes]);
};

const NAMED_ENTRYPOINT_TAG = 0xff;
const NAMED_ENTRYPOINT_MAX_BYTES = 31;

const BUILTIN_ENTRYPOINT_TAGS: Partial<Record<string, number>> = {
  default: 0,
  root: 1,
  do: 2,
  set_delegate: 3,
  remove_delegate: 4,
  deposit: 5,
  stake: 6,
  unstake: 7,
  finalize_unstake: 8,
  set_delegate_parameters: 9,
};

export const encodeEntrypoint = (entrypoint: string): Bytes => {
  const normalized = entrypoint === "do_" ? "do" : entrypoint;
  if (normalized.startsWith("%")) {
    throw new CustomError(`Entrypoint must not include "%": ${entrypoint}`);
  }
  const builtinTag = BUILTIN_ENTRYPOINT_TAGS[normalized];
  if (builtinTag !== undefined) {
    return Uint8Array.of(builtinTag);
  }
  const encoded = new TextEncoder().encode(entrypoint);
  if (encoded.length === 0 || encoded.length > NAMED_ENTRYPOINT_MAX_BYTES) {
    throw new CustomError(`Invalid entrypoint name: ${entrypoint}`);
  }
  return concatBytesList([Uint8Array.of(NAMED_ENTRYPOINT_TAG, encoded.length), encoded]);
};

export type OperationParameters = {
  entrypoint: string;
  value: MichelsonValue;
};

const isUnitMichelson = (value: MichelsonValue): boolean => {
  if (Array.isArray(value)) {
    return false;
  }
  const candidate = value as unknown as {
    prim?: string;
    args?: unknown[];
  } | null;
  return (
    candidate !== null &&
    candidate.prim === "Unit" &&
    (candidate.args === undefined || candidate.args.length === 0)
  );
};

export const encodeOptionalParameters = (
  parameters: OperationParameters | undefined
): Bytes => {
  if (!parameters) {
    return Uint8Array.of(0);
  }
  if (
    (parameters.entrypoint === "default" || parameters.entrypoint === "") &&
    isUnitMichelson(parameters.value)
  ) {
    return Uint8Array.of(0);
  }
  return concatBytesList([
    Uint8Array.of(0xff),
    encodeEntrypoint(parameters.entrypoint),
    encodeLazyExpr(parameters.value),
  ]);
};

/**
 * `Contract_repr` destination encoding: tag `0` plus a 21-byte `Account_hash`
 * for implicit accounts (`tz1`–`tz7`, `tza`), or tag `1` plus a 20-byte
 * contract hash and its 1-byte fixed padding for originated contracts (`KT1`).
 * Both forms are 22 bytes long.
 */
export const encodeContractDestination = (address: string): Bytes => {
  if (address.startsWith("KT1")) {
    return concatBytesList([
      Uint8Array.of(1),
      decodeContractHash(address),
      Uint8Array.of(0),
    ]);
  }
  return concatBytesList([Uint8Array.of(0), encodeAccountHashBytes(address)]);
};
