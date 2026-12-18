import { CustomError, decodeBase58Check } from "@amami/utils";
import { ValidationResult, validateAddress } from "@taquito/utils";

import {
  type Address,
  type ContractAddress,
  type ImplicitAddress,
  type SmartRollupAddress,
} from "./types";

const TZ6_PREFIX = Uint8Array.of(0x06, 0xa1, 0xab);
const TZ7_PREFIX = Uint8Array.of(0x06, 0xa1, 0xae);
const TZA_PREFIX = Uint8Array.of(0x06, 0xa1, 0xf1);

const isValidHashWithPrefix = (pkh: string, prefix: Uint8Array): boolean => {
  try {
    return decodeBase58Check(prefix, pkh).length === 20;
  } catch {
    return false;
  }
};

export const isAddressValid = (pkh: string) =>
  validateAddress(pkh) === ValidationResult.VALID ||
  isValidHashWithPrefix(pkh, TZ6_PREFIX) ||
  isValidHashWithPrefix(pkh, TZ7_PREFIX) ||
  isValidHashWithPrefix(pkh, TZA_PREFIX);

export const parsePkh = (pkh: string): Address => {
  if (isValidContractPkh(pkh)) {
    return parseContractPkh(pkh);
  }
  if (isValidImplicitPkh(pkh)) {
    return parseImplicitPkh(pkh);
  }
  if (isValidSmartRollupPkh(pkh)) {
    return parseSmartRollupPkh(pkh);
  }
  throw new CustomError(`Cannot parse address type: ${pkh}`);
};

export const isValidContractPkh = (pkh: string) => isAddressValid(pkh) && !!pkh.match(/^KT1\w+/);

export const isValidImplicitPkh = (pkh: string) =>
  isAddressValid(pkh) && !!pkh.match(/^(tz[1-7]|tza)\w+/);

export const isValidTzaPkh = (pkh: string) =>
  isAddressValid(pkh) && !!pkh.match(/^tza\w+/) && isValidHashWithPrefix(pkh, TZA_PREFIX);

export const isValidTz4Pkh = (pkh: string) => isAddressValid(pkh) && !!pkh.match(/^tz4\w+/);

/**
 * Key scheme behind a standalone Tezos account hash (`tz1` to `tz7`).
 * `tza` accounts are stateful: their schemes live in the account keyring.
 */
export type ImplicitPkhScheme =
  | "ed25519"
  | "secp256k1"
  | "p256"
  | "bls"
  | "ml-dsa-44"
  | "slh-dsa-sha2-128s"
  | "bls48";

const IMPLICIT_SCHEME_BY_PREFIX: Record<string, ImplicitPkhScheme> = {
  tz1: "ed25519",
  tz2: "secp256k1",
  tz3: "p256",
  tz4: "bls",
  tz5: "ml-dsa-44",
  tz6: "slh-dsa-sha2-128s",
  tz7: "bls48",
};

export const getImplicitScheme = (pkh: string): ImplicitPkhScheme | undefined =>
  isValidImplicitPkh(pkh) ? IMPLICIT_SCHEME_BY_PREFIX[pkh.slice(0, 3)] : undefined;

const IMPLICIT_SCHEME_BY_PUBLIC_KEY_PREFIX: Record<string, ImplicitPkhScheme> = {
  edpk: "ed25519",
  sppk: "secp256k1",
  p2pk: "p256",
  BLpk: "bls",
  mdpk: "ml-dsa-44",
  SLpk: "slh-dsa-sha2-128s",
};

/** Key scheme encoded by a Base58Check public key (`edpk`, `mdpk`, `SLpk`, ...). */
export const getSchemeFromPublicKey = (
  publicKey: string
): ImplicitPkhScheme | undefined =>
  IMPLICIT_SCHEME_BY_PUBLIC_KEY_PREFIX[publicKey.slice(0, 4)];

/**
 * Standalone implicit accounts which can be restored or derived from a
 * mnemonic/secret key (`tz1`–`tz4`). In Vienna `tz5`–`tz7` keys live in a
 * stateful account keyring, and `tza` accounts are derived by `Init_account`.
 */
export const isStandaloneImplicitAccountPkh = (pkh: string): boolean =>
  isValidImplicitPkh(pkh) && /^tz[1-4]\w+/.test(pkh);

export const isStatefulAccountPkh = (pkh: string): boolean => isValidTzaPkh(pkh);

/** Accounts that can be the source/signer of an operation (standalone or stateful). */
export const isAccountSourcePkh = (pkh: string): boolean =>
  isStandaloneImplicitAccountPkh(pkh) || isStatefulAccountPkh(pkh);

/** Standalone delegates accepted by the protocol (`tz1`–`tz4`). */
export const isValidDelegatePkh = (pkh: string): boolean =>
  isStandaloneImplicitAccountPkh(pkh);

/**
 * Destinations that can receive a transaction on Vienna: originated
 * contracts, standalone implicit accounts (`tz1`–`tz4`) and stateful `tza`
 * accounts. `tz5`/`tz6` cannot spend funds and `tz7` accounts are gated by a
 * protocol feature flag.
 */
export const isValidTransferRecipientPkh = (pkh: string): boolean =>
  isValidContractPkh(pkh) ||
  isStandaloneImplicitAccountPkh(pkh) ||
  isStatefulAccountPkh(pkh);

export const isValidSmartRollupPkh = (pkh: string) => isAddressValid(pkh) && !!pkh.match(/^sr1\w+/);

export const parseContractPkh = (pkh: string): ContractAddress => {
  if (isValidContractPkh(pkh)) {
    return { type: "contract", pkh };
  }
  throw new CustomError(`Invalid contract address: ${pkh}`);
};

export const parseImplicitPkh = (pkh: string): ImplicitAddress => {
  if (isValidImplicitPkh(pkh)) {
    return { type: "implicit", pkh };
  }
  throw new CustomError(`Invalid implicit address: ${pkh}`);
};

export const parseSmartRollupPkh = (pkh: string): SmartRollupAddress => {
  if (isValidSmartRollupPkh(pkh)) {
    return { type: "smart_rollup", pkh };
  }
  throw new CustomError(`Invalid smart rollup address: ${pkh}`);
};
