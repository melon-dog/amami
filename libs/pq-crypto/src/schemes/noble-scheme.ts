import { CustomError } from "@amami/utils";

import { MISSING_LENGTH_ERROR } from "../errors";
import {
  type Bytes,
  type SchemeFamily,
  type SchemeId,
  type SchemeLengths,
  type SignatureScheme,
} from "../types";

type NobleLengths = {
  seed?: number;
  publicKey?: number;
  secretKey?: number;
  signature?: number;
};

export type NobleScheme = {
  lengths: NobleLengths;
  keygen(seed?: Bytes): { publicKey: Bytes; secretKey: Bytes };
  sign(msg: Bytes, secretKey: Bytes): Bytes;
  verify(signature: Bytes, msg: Bytes, publicKey: Bytes): boolean;
};

const requireLength = (value: number | undefined, id: SchemeId, name: string): number => {
  if (value === undefined) {
    throw new CustomError(`${MISSING_LENGTH_ERROR} ${id}.${name}`);
  }
  return value;
};

export const nobleSchemeLengths = (
  id: SchemeId,
  noble: NobleScheme
): Omit<SchemeLengths, "seed"> & { seed: number | undefined } => ({
  pk: requireLength(noble.lengths.publicKey, id, "publicKey"),
  sk: requireLength(noble.lengths.secretKey, id, "secretKey"),
  sig: requireLength(noble.lengths.signature, id, "signature"),
  seed: noble.lengths.seed,
});

export const safeNobleVerify = (
  noble: NobleScheme,
  signature: Bytes,
  msg: Bytes,
  publicKey: Bytes
): boolean => {
  try {
    return noble.verify(signature, msg, publicKey);
  } catch {
    return false;
  }
};

export const makeNobleScheme = ({
  id,
  family,
  noble,
}: {
  id: SchemeId;
  family: SchemeFamily;
  noble: NobleScheme;
}): SignatureScheme => {
  const { seed, ...lengths } = nobleSchemeLengths(id, noble);

  return {
    id,
    family,
    stateful: false,
    lengths: { ...lengths, seed: requireLength(seed, id, "seed") },
    keygen: keySeed => {
      const { publicKey, secretKey } = noble.keygen(keySeed);
      return { scheme: id, publicKey, secretKey };
    },
    sign: (msg, secretKey) => noble.sign(msg, secretKey),
    verify: (signature, msg, publicKey) =>
      safeNobleVerify(noble, signature, msg, publicKey),
  };
};
