import { hmac } from "@noble/hashes/hmac.js";
import { sha512 } from "@noble/hashes/sha2.js";
import { concatBytes } from "@noble/hashes/utils.js";

/** A SLIP-21 node: 64 bytes, the first 32 derive children and the last 32 are its key. */
export type Slip21Node = Uint8Array;

const MASTER_KEY = new TextEncoder().encode("Symmetric key seed");

/** SLIP-21 master node: `HMAC-SHA512("Symmetric key seed", S)`. */
export const slip21MasterNode = (seed: Uint8Array): Slip21Node =>
  hmac(sha512, MASTER_KEY, seed);

/** SLIP-21 child node: `HMAC-SHA512(N[0:32], 0x00 || label)`. */
export const slip21ChildNode = (
  node: Slip21Node,
  label: string
): Slip21Node =>
  hmac(
    sha512,
    node.slice(0, 32),
    concatBytes(Uint8Array.of(0), new TextEncoder().encode(label))
  );

/** SLIP-21 node key: `N[32:64]`. */
export const slip21Key = (node: Slip21Node): Uint8Array => node.slice(32, 64);

/** Walks the given ASCII labels and returns the SLIP-21 key at the end. */
export const slip21DeriveKey = (
  seed: Uint8Array,
  labels: string[]
): Uint8Array =>
  slip21Key(labels.reduce(slip21ChildNode, slip21MasterNode(seed)));
