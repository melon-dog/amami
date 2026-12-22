import {
  encodePublicKey,
  encodeSecretKey,
  mlDsa44KeygenFromSeed,
  slhDsaKeygenFromInputs,
  slip21DeriveKey,
} from "@amami/pq-crypto";
import { mnemonicToSeedSync } from "bip39";

import { type RescueKeyMaterial } from "./rescueKeyInput";

export type PqScheme = "ml-dsa-44" | "slh-dsa-sha2-128s";

const SLIP28_ROOT = "SLIP-0028";
const TEZOS_COIN_TYPE = "1729";

const SCHEME_LABELS: Record<PqScheme, string> = {
  "ml-dsa-44": "ML-DSA-44",
  "slh-dsa-sha2-128s": "SLH-DSA-SHA2-128s",
};

/** SLIP-27 input labels of the scheme. */
export const inputLabelsOf = (scheme: PqScheme): string[] =>
  scheme === "ml-dsa-44" ? ["seed"] : ["SK.seed", "SK.prf", "PK.seed"];

/** `m / "SLIP-0028" / "1729" / <account> / "default" / <scheme> / <key index>`. */
export const keyringKeyPath = (
  accountIndex: number,
  scheme: PqScheme,
  keyIndex: number
): string[] => [
  SLIP28_ROOT,
  TEZOS_COIN_TYPE,
  String(accountIndex),
  "default",
  SCHEME_LABELS[scheme],
  String(keyIndex),
];

/** `m / "SLIP-0028" / "1729" / <account> / "rescue" / "SLH-DSA-SHA2-128s" / <key index>`. */
export const rescueKeyPath = (
  accountIndex: number,
  keyIndex: number
): string[] => [
  SLIP28_ROOT,
  TEZOS_COIN_TYPE,
  String(accountIndex),
  "rescue",
  SCHEME_LABELS["slh-dsa-sha2-128s"],
  String(keyIndex),
];

/** BIP39 seed reused across every SLIP-21 derivation of one account. */
export const deriveSlip21Seed = (
  mnemonic: string,
  passphrase = ""
): Uint8Array => new Uint8Array(mnemonicToSeedSync(mnemonic, passphrase));

/** `Key(N)[0:length]`: SLIP-27 input values are slices of the node key. */
const deriveInput = (
  mnemonic: string,
  labels: string[],
  length = 32,
  passphrase = "",
  seed?: Uint8Array
): Uint8Array =>
  slip21DeriveKey(seed ?? deriveSlip21Seed(mnemonic, passphrase), labels).slice(
    0,
    length
  );

/**
 * Salt of a seed-derived `tza` account:
 * `m / "SLIP-0028" / "1729" / <account> / "tza" / "salt"`, 16 bytes.
 *
 * This is an Amami scheme: no TZIP defines how a stateful account derives its
 * salt yet, but deriving it from the seed is what makes the counterfactual
 * address reproducible from the seed backup.
 *
 * TODO: copy the Tezos standard once it is defined. Changing the labels (or
 * the salt length) changes every derived `tza` address and its tests.
 */
export const deriveTzaSalt = ({
  mnemonic,
  accountIndex,
  passphrase,
  seed,
}: {
  mnemonic: string;
  accountIndex: number;
  passphrase?: string;
  seed?: Uint8Array;
}): Uint8Array =>
  deriveInput(
    mnemonic,
    [SLIP28_ROOT, TEZOS_COIN_TYPE, String(accountIndex), "tza", "salt"],
    16,
    passphrase,
    seed
  );

export const deriveRescueKey = ({
  mnemonic,
  accountIndex,
  keyIndex,
  passphrase,
  seed,
}: {
  mnemonic: string;
  accountIndex: number;
  keyIndex: number;
  passphrase?: string;
  /** Already derived BIP39 seed; skips the PBKDF2 run for every input. */
  seed?: Uint8Array;
}): RescueKeyMaterial => {
  const path = rescueKeyPath(accountIndex, keyIndex);
  const input = (label: string) =>
    deriveInput(mnemonic, [...path, label], 16, passphrase, seed);
  const { publicKey, secretKey } = slhDsaKeygenFromInputs(
    input("SK.seed"),
    input("SK.prf"),
    input("PK.seed")
  );
  return {
    name: "rescue_key",
    scheme: "slh-dsa-sha2-128s",
    publicKey: encodePublicKey("slh-dsa-sha2-128s", publicKey),
    secretKey: encodeSecretKey("slh-dsa-sha2-128s", {
      sk: secretKey,
      pk: publicKey,
    }),
  };
};

export const deriveKeyringKey = ({
  mnemonic,
  accountIndex,
  scheme,
  keyIndex,
  passphrase,
  seed,
}: {
  mnemonic: string;
  accountIndex: number;
  scheme: PqScheme;
  keyIndex: number;
  passphrase?: string;
  /** Already derived BIP39 seed; skips the PBKDF2 run for every input. */
  seed?: Uint8Array;
}): RescueKeyMaterial => {
  const path = keyringKeyPath(accountIndex, scheme, keyIndex);
  if (scheme === "ml-dsa-44") {
    const { publicKey, secretKey } = mlDsa44KeygenFromSeed(
      deriveInput(mnemonic, [...path, "seed"], 32, passphrase, seed)
    );
    return {
      name: "ml-dsa-44",
      scheme,
      publicKey: encodePublicKey(scheme, publicKey),
      secretKey: encodeSecretKey(scheme, { sk: secretKey, pk: publicKey }),
    };
  }
  const input = (label: string) =>
    deriveInput(mnemonic, [...path, label], 16, passphrase, seed);
  const { publicKey, secretKey } = slhDsaKeygenFromInputs(
    input("SK.seed"),
    input("SK.prf"),
    input("PK.seed")
  );
  return {
    name: "slh-dsa-sha2-128s",
    scheme,
    publicKey: encodePublicKey(scheme, publicKey),
    secretKey: encodeSecretKey(scheme, { sk: secretKey, pk: publicKey }),
  };
};
