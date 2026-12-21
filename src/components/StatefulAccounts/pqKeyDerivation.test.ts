import { sha256 } from "@noble/hashes/sha2.js";
import { decodePublicKey } from "@amami/pq-crypto";

import vectors from "./pqHdVectors.json";
import {
  type PqScheme,
  deriveKeyringKey,
  deriveRescueKey,
  rescueKeyPath,
} from "./pqKeyDerivation";

// The TZIP uses public test mnemonics: never use their keys for funds.
const allMnemonic = Array(12).fill("all").join(" ");

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");

describe("pqKeyDerivation", () => {
  it("builds the TZIP rescue path", () => {
    expect(rescueKeyPath(0, 0)).toEqual([
      "SLIP-0028",
      "1729",
      "0",
      "rescue",
      "SLH-DSA-SHA2-128s",
      "0",
    ]);
  });

  it("matches the TZIP rescue key example", () => {
    expect(
      deriveRescueKey({ mnemonic: allMnemonic, accountIndex: 0, keyIndex: 0 })
        .publicKey
    ).toBe("SLpk1ViUDAqHfntKMMDJxfaZ4jrWyiedrLTUtuYJFKBvpBqSTG684e");
  });

  it("derives distinct keys per account and index", () => {
    const base = deriveRescueKey({
      mnemonic: allMnemonic,
      accountIndex: 0,
      keyIndex: 0,
    });
    const otherAccount = deriveRescueKey({
      mnemonic: allMnemonic,
      accountIndex: 1,
      keyIndex: 0,
    });
    const otherIndex = deriveRescueKey({
      mnemonic: allMnemonic,
      accountIndex: 0,
      keyIndex: 1,
    });

    expect(otherAccount.publicKey).not.toBe(base.publicKey);
    expect(otherIndex.publicKey).not.toBe(base.publicKey);
  });

  it("derives deterministic ML-DSA-44 keyring keys", () => {
    const params = {
      mnemonic: allMnemonic,
      accountIndex: 0,
      scheme: "ml-dsa-44" as const,
      keyIndex: 0,
    };

    expect(deriveKeyringKey(params)).toEqual(deriveKeyringKey(params));
    expect(deriveKeyringKey(params).publicKey).toMatch(/^mdpk/);
  });
});

// Official vectors of the Tezos PQ HD derivation TZIP (CC0), pinned to the
// draft commit they were copied from.
describe.each(vectors)("TZIP vector: $description", vector => {
  it("matches the official public key hash", () => {
    const accountIndex = Number(vector.path[2]);
    const keyIndex = Number(vector.path[5]);
    const isRescue = vector.path[3] === "rescue";
    const scheme: PqScheme =
      vector.scheme === "ML-DSA-44" ? "ml-dsa-44" : "slh-dsa-sha2-128s";
    const key = isRescue
      ? deriveRescueKey({
          mnemonic: vector.mnemonic,
          accountIndex,
          keyIndex,
          passphrase: vector.passphrase,
        })
      : deriveKeyringKey({
          mnemonic: vector.mnemonic,
          accountIndex,
          scheme,
          keyIndex,
          passphrase: vector.passphrase,
        });
    const keyScheme = isRescue ? "slh-dsa-sha2-128s" : scheme;

    expect(
      hex(sha256(decodePublicKey(keyScheme, key.publicKey)))
    ).toBe(vector.public_key_sha256);
  });
});
