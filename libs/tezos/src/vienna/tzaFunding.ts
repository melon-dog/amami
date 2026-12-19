import { encodeKeyringStorage } from "./keyring";
import { VIENNA_ACCOUNT_OPERATION_LIMITS } from "./operations";

/** Assumed protocol constants when the node does not provide them. */
export const DEFAULT_TZA_INIT_COST_PER_BYTE = 250;
export const DEFAULT_TZA_INIT_ORIGINATION_SIZE = 257;
/** Safety margin over the fixed `Init_account` fee and storage burn. */
export const TZA_INIT_BALANCE_BUFFER_MUTEZ = 50_000;

export type MinimumTzaInitBalanceParams = {
  keys: Array<{ name: string; publicKey: string }>;
  costPerByte?: number;
  originationSize?: number;
  feeMutez?: number;
  bufferMutez?: number;
};

/**
 * Tez a counterfactual `tza` account needs to pay for its own `Init_account`:
 * the fixed operation fee plus the storage burn of the keyring and the account
 * allocation, with a small safety margin.
 */
export const minimumTzaInitBalanceMutez = ({
  keys,
  costPerByte = DEFAULT_TZA_INIT_COST_PER_BYTE,
  originationSize = DEFAULT_TZA_INIT_ORIGINATION_SIZE,
  feeMutez = Number(VIENNA_ACCOUNT_OPERATION_LIMITS.fee),
  bufferMutez = TZA_INIT_BALANCE_BUFFER_MUTEZ,
}: MinimumTzaInitBalanceParams): number => {
  const keyringBytes = encodeKeyringStorage(keys).bytes.length;
  return (
    feeMutez + (keyringBytes + originationSize) * costPerByte + bufferMutez
  );
};
