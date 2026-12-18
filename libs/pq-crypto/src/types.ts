export type Bytes = Uint8Array;

/**
 * Post-quantum account key schemes accepted by protocol Vienna:
 * - `ml-dsa-44` (tz5): ML-DSA-44, FIPS 204
 * - `slh-dsa-sha2-128s` (tz6): SLH-DSA-SHA2-128s, FIPS 205
 */
export type SchemeId = "ml-dsa-44" | "slh-dsa-sha2-128s";

export type SchemeFamily = "lattice" | "hash";

export type SchemeLengths = {
  pk: number;
  sk: number;
  sig: number;
  seed: number;
};

export type KeyPair = {
  scheme: SchemeId;
  publicKey: Bytes;
  secretKey: Bytes;
};

export type SignatureScheme = {
  id: SchemeId;
  family: SchemeFamily;
  stateful: boolean;
  lengths: SchemeLengths;
  keygen(seed: Bytes): KeyPair;
  sign(msg: Bytes, secretKey: Bytes): Bytes;
  verify(signature: Bytes, msg: Bytes, publicKey: Bytes): boolean;
};
