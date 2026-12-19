import { type ImplicitAccount } from "@amami/core";
import {
  VIENNA_ACCOUNT_OPERATION_LIMITS,
  VIENNA_REVEAL_OPERATION_LIMITS,
  encodeKeyringStorage,
} from "@amami/tezos";

/** Assumed cost per stored byte when the node constants are not read. */
export const DEFAULT_UPGRADE_COST_PER_BYTE = 250;
/** Safety margin over the fixed fees and the keyring storage burn. */
export const UPGRADE_BALANCE_BUFFER_MUTEZ = 50_000;

export type MinimumUpgradeBalanceParams = {
  account: Pick<ImplicitAccount, "pk">;
  rescuePublicKey: string;
  needsReveal: boolean;
  costPerByte?: number;
  bufferMutez?: number;
};

/**
 * Tez an account needs to upgrade in place: the operation fee, the optional
 * Reveal fee, the storage burn of its new keyring and a safety margin.
 */
export const minimumUpgradeBalanceMutez = ({
  account,
  rescuePublicKey,
  needsReveal,
  costPerByte = DEFAULT_UPGRADE_COST_PER_BYTE,
  bufferMutez = UPGRADE_BALANCE_BUFFER_MUTEZ,
}: MinimumUpgradeBalanceParams): number => {
  const keyringBytes = encodeKeyringStorage([
    { name: "default", publicKey: account.pk },
    { name: "rescue_key", publicKey: rescuePublicKey },
  ]).bytes.length;
  const fee = Number(VIENNA_ACCOUNT_OPERATION_LIMITS.fee);
  const revealFee = needsReveal
    ? Number(VIENNA_REVEAL_OPERATION_LIMITS.fee)
    : 0;
  return fee + revealFee + keyringBytes * costPerByte + bufferMutez;
};
