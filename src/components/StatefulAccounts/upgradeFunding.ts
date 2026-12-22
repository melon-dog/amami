import { type ImplicitAccount } from "@amami/core";
import { ML_DSA_44_PUBLIC_KEY_BYTES } from "@amami/pq-crypto";
import {
  VIENNA_ACCOUNT_OPERATION_LIMITS,
  VIENNA_REVEAL_OPERATION_LIMITS,
  encodeKeyringStorage,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";

/** Assumed cost per stored byte when the node constants are not read. */
export const DEFAULT_UPGRADE_COST_PER_BYTE = 250;
/** Safety margin over the fixed fees and the keyring storage burn. */
export const UPGRADE_BALANCE_BUFFER_MUTEZ = 50_000;

export type MinimumUpgradeBalanceParams = {
  account: Pick<ImplicitAccount, "pk">;
  /** Rescue key installed by the upgrade; required in `full` mode. */
  rescuePublicKey?: string;
  needsReveal: boolean;
  /** `full` upgrades and rotates, `rotate` only replaces the default key. */
  mode?: "full" | "rotate";
  costPerByte?: number;
  bufferMutez?: number;
};

/**
 * Tez an account needs to upgrade in place, install a post-quantum default
 * and drop the classic signing key: the fees of both operations, the optional
 * Reveal fee, the keyring storage burn and a safety margin.
 */
export const minimumUpgradeBalanceMutez = ({
  account,
  rescuePublicKey,
  needsReveal,
  mode = "full",
  costPerByte = DEFAULT_UPGRADE_COST_PER_BYTE,
  bufferMutez = UPGRADE_BALANCE_BUFFER_MUTEZ,
}: MinimumUpgradeBalanceParams): number => {
  const fee = Number(VIENNA_ACCOUNT_OPERATION_LIMITS.fee);
  // The second `set_keys` operation allocates the ML-DSA-44 public key in the
  // keyring. Its exact Micheline size is only known after deriving it, so the
  // raw key size is used as a conservative estimate.
  const addedDefaultKeyBurn = ML_DSA_44_PUBLIC_KEY_BYTES * costPerByte;

  if (mode === "rotate") {
    return fee + addedDefaultKeyBurn + bufferMutez;
  }
  if (!rescuePublicKey) {
    throw new CustomError("The upgrade balance needs the rescue public key.");
  }
  const keyringBytes = encodeKeyringStorage([
    { name: "default", publicKey: account.pk },
    { name: "rescue_key", publicKey: rescuePublicKey },
  ]).bytes.length;
  const revealFee = needsReveal
    ? Number(VIENNA_REVEAL_OPERATION_LIMITS.fee)
    : 0;

  return (
    fee +
    revealFee +
    keyringBytes * costPerByte +
    fee +
    addedDefaultKeyBurn +
    bufferMutez
  );
};
