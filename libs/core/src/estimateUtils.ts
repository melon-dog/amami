import {
  type Estimation,
  type ImplicitPkhScheme,
  type ViennaKeyScheme,
  extraSignatureFeeBytes,
  forAuthEnvelopeOverheadBytes,
  getImplicitScheme,
  getSchemeFromPublicKey,
  taquitoUnaccountedSignatureBytes,
} from "@amami/tezos";
import { type Estimate } from "@taquito/taquito";

import { type ImplicitAccount } from "./Account";

/** Scheme of the key that signs for an account (keyring default, else address/pk). */
export const getSignerScheme = (
  signer: ImplicitAccount,
  selectedScheme?: ImplicitPkhScheme
): ImplicitPkhScheme | undefined =>
  selectedScheme ??
  signer.keyring?.keys.find(key => key.name === "default")?.scheme ??
  getImplicitScheme(signer.address.pkh) ??
  getSchemeFromPublicKey(signer.pk);

export const namedSignatureFeeBytesFor = (
  scheme: ImplicitPkhScheme,
  keyName: string
): number => {
  if (scheme === "bls48") {
    return 0;
  }
  return (
    extraSignatureFeeBytes(scheme as ViennaKeyScheme) +
    forAuthEnvelopeOverheadBytes(scheme as ViennaKeyScheme, keyName)
  );
};

export const plainSignatureFeeBytesFor = (
  scheme: ImplicitPkhScheme
): number => {
  if (scheme === "bls48") {
    return 0;
  }
  return extraSignatureFeeBytes(scheme as ViennaKeyScheme);
};

export type SigningKeySelection = {
  keyName: string;
  scheme: ImplicitPkhScheme;
};

export const estimateToEstimation = (estimate: Estimate): Estimation => ({
  storageLimit: estimate.storageLimit,
  gasLimit: estimate.gasLimit,
  // The way Taquito works we need to take the max of suggestedFeeMutez and totalCost
  // because the suggestedFeeMutez does not include the storage & execution cost
  // and in these cases totalCost is the one to go with (so for contract calls)
  // though totalCost doesn't work well for simple tez transfers and suggestedFeeMutez is more accurate
  fee: Math.max(estimate.suggestedFeeMutez, estimate.totalCost),
});

/**
 * Adds the protocol fee for signature bytes Taquito's estimator did not
 * account for (SLH-DSA-SHA2-128s / tz6), splitting the cost across the batch
 * estimates the same way Taquito splits operation size.
 */
export const applyExtraBytesFeeAdjustment = (
  estimations: Estimation[],
  extraBytes: number,
  feePerByteMutez: number
): Estimation[] => {
  if (extraBytes <= 0 || estimations.length === 0) {
    return estimations;
  }
  const feeDelta = Math.ceil((extraBytes * feePerByteMutez) / estimations.length);
  return estimations.map(estimation => ({
    ...estimation,
    fee: estimation.fee + feeDelta,
  }));
};

export const applySignatureFeeAdjustment = (
  estimations: Estimation[],
  scheme: ImplicitPkhScheme | undefined,
  feePerByteMutez: number
): Estimation[] =>
  scheme
    ? applyExtraBytesFeeAdjustment(
        estimations,
        taquitoUnaccountedSignatureBytes(scheme),
        feePerByteMutez
      )
    : estimations;
