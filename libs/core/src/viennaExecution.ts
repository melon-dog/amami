import {
  DEFAULT_FEE_PER_BYTE_MUTEZ,
  type Estimation,
  type Network,
  type RevealContent,
  type TransactionContent,
  VIENNA_REVEAL_OPERATION_LIMITS,
  type ViennaSigningContext,
  bytesToHex,
  encodeSignatureRaw,
  encodeTransactionsUnsignedBytes,
  encodeTransactionsWithRevealUnsignedBytes,
  getViennaChainContext,
  hexToBytes,
  isValidTzaPkh,
  keyringAuthenticatorHash,
  parseFeePerByteMutez,
  signForAuthOperation,
} from "@amami/tezos";
import { type BatchWalletOperation, type TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";

import {
  type EstimatedAccountOperations,
  type ImplicitOperations,
  type ProposalOperations,
} from "./AccountOperations";
import {
  type SigningKeySelection,
  applyExtraBytesFeeAdjustment,
  getSignerScheme,
  namedSignatureFeeBytesFor,
  plainSignatureFeeBytesFor,
} from "./estimateUtils";
import { operationsToWalletParams } from "./helpers";
import {
  type Operation,
  makeFA12TransactionParameter,
  makeFA2TransactionParameter,
  makeMultisigProposeOperation,
} from "./Operation";

type ParameterValue = NonNullable<TransactionContent["parameters"]>["value"];

export const DEFAULT_TZA_ESTIMATE: Estimation = {
  fee: 10000,
  gasLimit: 10000,
  storageLimit: 1000,
};

type NonNativeOperations = ImplicitOperations | ProposalOperations;

/** True when a top-level tez transfer targets a counterfactual/stateful tza account. */
export const hasTzaOperationDestination = (
  operations: NonNativeOperations
): boolean =>
  operations.operations.some(
    operation =>
      operation.type === "tez" && isValidTzaPkh(operation.recipient.pkh)
  );

const getFeePerByteMutez = async (
  tezosToolkit: TezosToolkit
): Promise<number> => {
  try {
    const filter = await tezosToolkit.rpc.getMempoolFilter({
      include_default: true,
    });
    return parseFeePerByteMutez(filter.minimal_nanotez_per_byte);
  } catch {
    return DEFAULT_FEE_PER_BYTE_MUTEZ;
  }
};

export const estimateTzaOperations = async (
  operations: NonNativeOperations,
  network: Network,
  tezosToolkit: TezosToolkit,
  chainId: string,
  signingKey?: SigningKeySelection
): Promise<EstimatedAccountOperations> => {
  const source = operations.signer.address.pkh;
  const namedSignature = isValidTzaPkh(source) || !!operations.signer.keyring;
  const selectedKeyName = signingKey?.keyName ?? "default";
  const signerScheme = getSignerScheme(operations.signer, signingKey?.scheme);
  const extraSignatureBytes = signerScheme
    ? namedSignature
      ? namedSignatureFeeBytesFor(signerScheme, selectedKeyName)
      : plainSignatureFeeBytesFor(signerScheme)
    : 0;
  const feePerByteMutez =
    extraSignatureBytes > 0
      ? await getFeePerByteMutez(tezosToolkit)
      : DEFAULT_FEE_PER_BYTE_MUTEZ;

  const operationCount =
    operations.type === "proposal" ? 1 : operations.operations.length;
  const baseEstimates = Array.from(
    { length: operationCount },
    () => ({ ...DEFAULT_TZA_ESTIMATE })
  );
  let revealEstimate: Estimation | undefined;
  if (!isValidTzaPkh(source)) {
    try {
      const managerKey = await tezosToolkit.rpc.getManagerKey(source);
      if (!managerKey) {
        revealEstimate = {
          fee: Number(VIENNA_REVEAL_OPERATION_LIMITS.fee),
          gasLimit: Number(VIENNA_REVEAL_OPERATION_LIMITS.gas_limit),
          storageLimit: Number(VIENNA_REVEAL_OPERATION_LIMITS.storage_limit),
        };
      }
    } catch {
      // If the manager key cannot be read, keep the operation estimate only.
    }
  }
  return {
    ...operations,
    network,
    chainId,
    ...(namedSignature && signerScheme
      ? { signingKey: { keyName: selectedKeyName, scheme: signerScheme } }
      : {}),
    ...(revealEstimate ? { revealEstimate } : {}),
    estimates: applyExtraBytesFeeAdjustment(
      baseEstimates,
      extraSignatureBytes,
      feePerByteMutez
    ),
  };
};

const transactionContentOf = (
  operation: Operation,
  source: string,
  estimate: Estimation,
  counter: string
): TransactionContent => {
  const base = {
    source,
    fee: estimate.fee,
    counter,
    gas_limit: estimate.gasLimit,
    storage_limit: estimate.storageLimit,
  };

  switch (operation.type) {
    case "tez":
      return {
        ...base,
        amount: operation.amount,
        destination: operation.recipient.pkh,
      };
    case "contract_call":
      return {
        ...base,
        amount: operation.amount,
        destination: operation.contract.pkh,
        parameters: {
          entrypoint: operation.entrypoint,
          value: operation.args as unknown as ParameterValue,
        },
      };
    case "fa1.2": {
      const parameter = makeFA12TransactionParameter(operation);
      return {
        ...base,
        amount: 0,
        destination: operation.contract.pkh,
        parameters: {
          entrypoint: parameter.entrypoint,
          value: parameter.value as unknown as ParameterValue,
        },
      };
    }
    case "fa2": {
      const parameter = makeFA2TransactionParameter(operation);
      return {
        ...base,
        amount: 0,
        destination: operation.contract.pkh,
        parameters: {
          entrypoint: parameter.entrypoint,
          value: parameter.value as unknown as ParameterValue,
        },
      };
    }
    case "stake":
    case "unstake": {
      const entrypoint = operation.type === "stake" ? "stake" : "unstake";
      return {
        ...base,
        amount: operation.amount,
        destination: source,
        parameters: { entrypoint, value: { prim: "Unit" } },
      };
    }
    case "finalize_unstake":
      return {
        ...base,
        amount: 0,
        destination: source,
        parameters: {
          entrypoint: "finalize_unstake",
          value: { prim: "Unit" },
        },
      };
    case "delegation":
    case "undelegation":
    case "contract_origination":
      throw new CustomError(
        `${operation.type} operations are not allowed for tza accounts.`
      );
  }
};

const collectPreapplyFailures = (results: unknown): string[] => {
  if (!Array.isArray(results)) {
    return [];
  }
  const failures: string[] = [];
  for (const batch of results as Array<Record<string, any>>) {
    for (const content of batch.contents ?? []) {
      const result = content?.metadata?.operation_result;
      if (result?.status && result.status !== "applied") {
        failures.push(JSON.stringify(result.errors ?? result));
      }
      for (const internal of content?.metadata?.internal_operation_results ??
        []) {
        if (
          internal?.result?.status &&
          internal.result.status !== "applied"
        ) {
          failures.push(JSON.stringify(internal.result.errors ?? internal.result));
        }
      }
    }
  }
  return failures;
};

const collectOriginatedContracts = (results: unknown): string[] => {
  if (!Array.isArray(results)) {
    return [];
  }
  return (results as Array<Record<string, any>>).flatMap(batch =>
    (batch.contents ?? []).flatMap((content: any) =>
      content.kind === "origination"
        ? content?.metadata?.operation_result?.originated_contracts ?? []
        : []
    )
  );
};

const executeTzaOperations = async (
  operations: EstimatedAccountOperations,
  tezosToolkit: TezosToolkit,
  signing: ViennaSigningContext
) => {
  if (operations.type === "native_multisig") {
    throw new CustomError("Native multisig operations require all participants");
  }
  const source = signing.accountPkh;
  const rawOperations: Operation[] =
    operations.type === "proposal"
      ? [
          makeMultisigProposeOperation(
            operations.sender.address as any,
            operations.operations
          ),
        ]
      : operations.operations;
  if (rawOperations.length !== operations.estimates.length) {
    throw new CustomError("Missing operation estimates for this transaction.");
  }

  const context = await getViennaChainContext(tezosToolkit.rpc, source);
  const estimatedSigningKey = operations.signingKey;
  const estimatedScheme = getSignerScheme(
    operations.signer,
    estimatedSigningKey?.scheme
  );
  const estimatedExtraBytes = estimatedScheme
    ? namedSignatureFeeBytesFor(
        estimatedScheme,
        estimatedSigningKey?.keyName ?? "default"
      )
    : 0;
  const extraBytes = Math.max(
    0,
    namedSignatureFeeBytesFor(signing.scheme, signing.keyName) -
      estimatedExtraBytes
  );
  const feePerByteMutez =
    extraBytes > 0
      ? await getFeePerByteMutez(tezosToolkit)
      : DEFAULT_FEE_PER_BYTE_MUTEZ;
  const extraFeePerOp = Math.ceil(
    (extraBytes * feePerByteMutez) / rawOperations.length
  );
  let counter = BigInt(context.counter);
  const contents = rawOperations.map((operation, index) => {
    const estimate = operations.estimates[index];
    const content = transactionContentOf(
      operation,
      source,
      {
        ...estimate,
        fee: Math.ceil(estimate.fee) + extraFeePerOp,
      },
      counter.toString()
    );
    counter += 1n;
    return content;
  });
  const unsignedBytes = encodeTransactionsUnsignedBytes({
    branch: context.branch,
    contents,
  });
  const authenticatorHash = keyringAuthenticatorHash(
    signing.keyring.keys.map(({ name, publicKey }) => ({ name, publicKey }))
  );
  const signed = await signForAuthOperation({
    unsignedBytes,
    chainId: operations.chainId!,
    authenticatorHash,
    keyName: signing.keyName,
    scheme: signing.scheme,
    secretKey: signing.secretKey,
  });
  const opHash = await tezosToolkit.rpc.injectOperation(
    bytesToHex(signed.signedOperationBytes)
  );

  return {
    opHash,
    hash: opHash,
    signedBytes: bytesToHex(signed.signedOperationBytes),
    getOriginatedContractAddresses: () => [] as string[],
  };
};

export const executeLegacyTzaDestinationOperations = async (
  operations: EstimatedAccountOperations,
  tezosToolkit: TezosToolkit
) => {
  if (operations.type === "native_multisig") {
    throw new CustomError("Native multisig operations require all participants");
  }
  const source = operations.signer.address.pkh;
  const rawOperations =
    operations.type === "proposal"
      ? [
          makeMultisigProposeOperation(
            operations.sender.address as any,
            operations.operations
          ),
        ]
      : operations.operations;
  if (rawOperations.length !== operations.estimates.length) {
    throw new CustomError("Missing operation estimates for this transaction.");
  }
  const [context, managerKey] = await Promise.all([
    getViennaChainContext(tezosToolkit.rpc, source),
    tezosToolkit.rpc.getManagerKey(source),
  ]);
  let counter = BigInt(context.counter);
  let reveal: RevealContent | undefined;
  if (!managerKey) {
    reveal = {
      source,
      fee: VIENNA_REVEAL_OPERATION_LIMITS.fee,
      counter: counter.toString(),
      gas_limit: VIENNA_REVEAL_OPERATION_LIMITS.gas_limit,
      storage_limit: VIENNA_REVEAL_OPERATION_LIMITS.storage_limit,
      public_key: operations.signer.pk,
    };
    counter += 1n;
  }
  const contents = rawOperations.map((operation, index) => {
    const content = transactionContentOf(
      operation,
      source,
      operations.estimates[index],
      counter.toString()
    );
    counter += 1n;
    return content;
  });
  const unsignedBytes = encodeTransactionsWithRevealUnsignedBytes({
    branch: context.branch,
    reveal,
    contents,
  });
  const signed = await tezosToolkit.signer.sign(
    bytesToHex(unsignedBytes),
    Uint8Array.of(0x03)
  );
  const signedBytes = signed.sbytes;
  const opHash = await tezosToolkit.rpc.injectOperation(signedBytes);

  return {
    opHash,
    hash: opHash,
    signedBytes,
    getOriginatedContractAddresses: () => [] as string[],
  };
};

const executeStatefulImplicitOperations = async (
  operations: EstimatedAccountOperations,
  tezosToolkit: TezosToolkit,
  signing: ViennaSigningContext
) => {
  if (operations.type === "native_multisig") {
    throw new CustomError("Native multisig operations require all participants");
  }
  const workflow = tezosToolkit.prepareFor({ pkh: signing.accountPkh });
  const walletParams = operationsToWalletParams(operations);
  const estimatedSigningKey = operations.signingKey;
  const estimatedScheme = getSignerScheme(
    operations.signer,
    estimatedSigningKey?.scheme
  );
  const estimatedExtraBytes = estimatedScheme
    ? namedSignatureFeeBytesFor(
        estimatedScheme,
        estimatedSigningKey?.keyName ?? "default"
      )
    : 0;
  const extraBytes = Math.max(
    0,
    namedSignatureFeeBytesFor(signing.scheme, signing.keyName) -
      estimatedExtraBytes
  );
  const feePerByteMutez =
    extraBytes > 0
      ? await getFeePerByteMutez(tezosToolkit)
      : DEFAULT_FEE_PER_BYTE_MUTEZ;
  const extraFeePerOp = Math.ceil(
    (extraBytes * feePerByteMutez) / Math.max(1, walletParams.length)
  );
  const prepared = await workflow.prepare.batch(
    walletParams.map(param => ({
      ...param,
      fee: Math.ceil(Number(param.fee ?? 0)) + extraFeePerOp,
    })) as any
  );
  const signable = await workflow.toSignable(prepared);
  const unsignedBytes = hexToBytes(signable.unsignedBytes);
  const authenticatorHash = keyringAuthenticatorHash(
    signing.keyring.keys.map(({ name, publicKey }) => ({ name, publicKey }))
  );
  const signed = await signForAuthOperation({
    unsignedBytes,
    chainId: operations.chainId!,
    authenticatorHash,
    keyName: signing.keyName,
    scheme: signing.scheme,
    secretKey: signing.secretKey,
  });
  const signature = encodeSignatureRaw(signing.scheme, signed.signature);
  const results = await tezosToolkit.rpc.preapplyOperations([
    {
      branch: prepared.opOb.branch,
      contents: prepared.opOb.contents,
      protocol: prepared.opOb.protocol,
      signature: {
        authenticator_hash: bytesToHex(authenticatorHash),
        key_name: signing.keyName,
        signature,
      },
    } as any,
  ]);
  if (!Array.isArray(results)) {
    throw new CustomError("The node failed to preapply the operation.");
  }
  const failures = collectPreapplyFailures(results);
  if (failures.length > 0) {
    throw new CustomError(`Operation rejected: ${failures.join("; ")}`);
  }
  const originated = collectOriginatedContracts(results);
  const opHash = await tezosToolkit.rpc.injectOperation(
    bytesToHex(signed.signedOperationBytes)
  );

  return {
    opHash,
    hash: opHash,
    signedBytes: bytesToHex(signed.signedOperationBytes),
    getOriginatedContractAddresses: () => originated,
  };
};

export const executeViennaOperations = async (
  operations: EstimatedAccountOperations,
  tezosToolkit: TezosToolkit,
  signing: ViennaSigningContext
): Promise<BatchWalletOperation> => {
  const result =
    isValidTzaPkh(signing.accountPkh) ||
    (operations.type !== "native_multisig" &&
      hasTzaOperationDestination(operations))
      ? await executeTzaOperations(operations, tezosToolkit, signing)
      : await executeStatefulImplicitOperations(operations, tezosToolkit, signing);
  return result as unknown as BatchWalletOperation;
};
