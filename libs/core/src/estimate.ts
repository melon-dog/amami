import {
  DEFAULT_FEE_PER_BYTE_MUTEZ,
  type Network,
  type ViennaKeyScheme,
  attachStatefulSimulation,
  isValidTzaPkh,
  makeToolkit,
  parseFeePerByteMutez,
  taquitoUnaccountedSignatureBytes,
} from "@amami/tezos";

import { type AccountOperations, type EstimatedAccountOperations } from "./AccountOperations";
import {
  type SigningKeySelection,
  applyExtraBytesFeeAdjustment,
  estimateToEstimation,
  getSignerScheme,
  namedSignatureFeeBytesFor,
} from "./estimateUtils";
import { operationsToBatchParams } from "./helpers";
import { estimateNativeMultisig } from "./nativeMultisig";
import { estimateTzaOperations, hasTzaOperationDestination } from "./viennaExecution";

/**
 * Estimates (and simulates the execution of) the operations.
 *
 * @param operations - operations to be estimated with a particular transaction signer
 * @param network -
 * @returns operations with their estimated fees, gas and storage limits
 */
export type EstimateOptions = {
  signingKey?: SigningKeySelection;
};

export const estimate = async (
  operations: AccountOperations,
  network: Network,
  options: EstimateOptions = {}
): Promise<EstimatedAccountOperations> => {
  if (operations.type === "native_multisig") {
    return estimateNativeMultisig(operations, network);
  }

  const proof =
    operations.signer.type === "secret_key" ? operations.signer.proof : undefined;
  const tezosToolkit = await makeToolkit({
    type: "fake",
    signer: { pk: operations.signer.pk, address: operations.signer.address, proof },
    network,
  });
  const chainId = await tezosToolkit.rpc.getChainId();
  if (
    isValidTzaPkh(operations.signer.address.pkh) ||
    hasTzaOperationDestination(operations)
  ) {
    return estimateTzaOperations(
      operations,
      network,
      tezosToolkit,
      chainId,
      options.signingKey
    );
  }
  const signerKeyring = operations.signer.keyring;
  const defaultKey = signerKeyring?.keys.find(key => key.name === "default");
  const selectedKeyName = options.signingKey?.keyName ?? "default";
  const signerScheme = getSignerScheme(
    operations.signer,
    options.signingKey?.scheme
  );
  const signingKey =
    signerKeyring && signerScheme
      ? {
          keyName: selectedKeyName,
          scheme: signerScheme,
        }
      : options.signingKey;
  if (
    signerKeyring &&
    defaultKey &&
    signerScheme &&
    signerScheme !== "bls48"
  ) {
    attachStatefulSimulation(tezosToolkit, {
      accountPkh: operations.signer.address.pkh,
      keyring: signerKeyring,
      keyName: selectedKeyName,
      scheme: signerScheme as ViennaKeyScheme,
    });
  }
  const batchParams = operationsToBatchParams(operations);
  const estimates = await tezosToolkit.estimate.batch(batchParams);
  const extraSignatureBytes =
    signerScheme && signerKeyring
      ? namedSignatureFeeBytesFor(signerScheme, selectedKeyName)
      : signerScheme
        ? taquitoUnaccountedSignatureBytes(signerScheme)
        : 0;
  let feePerByteMutez = DEFAULT_FEE_PER_BYTE_MUTEZ;

  if (extraSignatureBytes > 0) {
    try {
      const filter = await tezosToolkit.rpc.getMempoolFilter({ include_default: true });
      feePerByteMutez = parseFeePerByteMutez(filter.minimal_nanotez_per_byte);
    } catch {
      // Fall back to the 1 mutez/byte default when mempool/filter is unavailable.
    }
  }

  let revealEstimate = undefined;
  // taquito automatically adds a reveal operation (sometimes)
  // if an account is not revealed yet
  if (estimates.length > batchParams.length) {
    revealEstimate = applyExtraBytesFeeAdjustment(
      [estimateToEstimation(estimates.shift()!)],
      extraSignatureBytes,
      feePerByteMutez
    )[0];
  }

  return {
    ...operations,
    network,
    chainId,
    ...(signingKey ? { signingKey } : {}),
    estimates: applyExtraBytesFeeAdjustment(
      estimates.map(estimateToEstimation),
      extraSignatureBytes,
      feePerByteMutez
    ),
    revealEstimate,
  };
};
