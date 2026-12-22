import {
  DEFAULT_FEE_PER_BYTE_MUTEZ,
  DEFAULT_FEE_PER_GAS_MUTEZ,
  DEFAULT_MINIMAL_FEE_MUTEZ,
  type Estimation,
  type ManagerContent,
  type Network,
  type OriginationContent,
  type RevealContent,
  type TransactionContent,
  VIENNA_REVEAL_OPERATION_LIMITS,
  type ViennaKeyScheme,
  type ViennaSigningContext,
  assertViennaSignedOperationSize,
  assertViennaUnsignedOperationSize,
  bytesToHex,
  concatBytesList,
  dummyForAuthSignatureJson,
  encodeManagerContentsUnsignedBytes,
  encodeSignatureRaw,
  forAuthSignatureJson,
  getViennaChainContext,
  hexToBytes,
  isValidMichelson,
  isValidTzaPkh,
  keyringAuthenticatorHash,
  namedOperationSignatureBytes,
  parseFeePerByteMutez,
  parseFeePerGasMutez,
  parseMinimalFeeMutez,
  publicKeyScheme,
  signForAuthOperation,
  signatureWireBytes,
} from "@amami/tezos";
import { Schema } from "@taquito/michelson-encoder";
import { type BatchWalletOperation, type TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";

import {
  type EstimatedAccountOperations,
  type ImplicitOperations,
  type ProposalOperations,
} from "./AccountOperations";
import {
  type SigningKeySelection,
  getSignerScheme,
  namedSignatureFeeBytesFor,
} from "./estimateUtils";
import { operationsToWalletParams } from "./helpers";
import { type NativeMultisigAccount } from "./NativeMultisigTypes";
import {
  type Operation,
  makeFA12TransactionParameter,
  makeFA2TransactionParameter,
  makeMultisigProposeOperation,
} from "./Operation";

type ParameterValue = NonNullable<TransactionContent["parameters"]>["value"];

export const DEFAULT_TZA_FEE_PARAMS = {
  minimalFeeMutez: DEFAULT_MINIMAL_FEE_MUTEZ,
  feePerGasMutez: DEFAULT_FEE_PER_GAS_MUTEZ,
  feePerByteMutez: DEFAULT_FEE_PER_BYTE_MUTEZ,
};

const TZA_PLAIN_SIMULATION_SIGNATURE =
  "edsigtkpiSSschcaCt9pUVrpNPf7TTcgvgDEDD6NCEHMy8NNQJCGnMfLZzYoQj74yLjo9wx6MPVV29CvVzgi7qEcEUok3k7AuMg";

const TZA_SIMULATION_GAS_BUFFER_MILLIGAS = 100_000;
const TZA_SIMULATION_STORAGE_BUFFER = 20;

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

const getSimulationFeeParams = async (tezosToolkit: TezosToolkit) => {
  try {
    const filter = (await tezosToolkit.rpc.getMempoolFilter({
      include_default: true,
    })) as {
      minimal_fees?: unknown;
      minimal_nanotez_per_gas_unit?: unknown;
      minimal_nanotez_per_byte?: unknown;
    };
    return {
      minimalFeeMutez: parseMinimalFeeMutez(filter.minimal_fees),
      feePerGasMutez: parseFeePerGasMutez(
        filter.minimal_nanotez_per_gas_unit
      ),
      feePerByteMutez: parseFeePerByteMutez(filter.minimal_nanotez_per_byte),
    };
  } catch {
    return DEFAULT_TZA_FEE_PARAMS;
  }
};

type SimulationResult = {
  status?: string;
  consumed_milligas?: string | number;
  allocated_destination_contract?: boolean;
  originated_contracts?: unknown[];
  paid_storage_size_diff?: string | number;
  storage_size?: string | number;
  global_address?: unknown;
};

const getSimulationResultUsage = (
  content: any,
  originationSize: number
): { consumedMilligas: number; storageBytes: number } => {
  const operationResult = content?.metadata?.operation_result as
    | SimulationResult
    | undefined;
  const internals = Array.isArray(
    content?.metadata?.internal_operation_results
  )
    ? (content.metadata.internal_operation_results as Array<{
        result?: SimulationResult;
      }>)
    : [];
  const results = [
    operationResult,
    ...internals.map(internal => internal.result),
  ].filter((result): result is SimulationResult => !!result);
  if (results.length === 0) {
    throw new CustomError(
      "The node returned a simulation result without metadata."
    );
  }
  let consumedMilligas = 0;
  let storageBytes = 0;
  for (const result of results) {
    consumedMilligas += Number(result.consumed_milligas ?? 0);
    if (result.allocated_destination_contract) {
      storageBytes += originationSize;
    }
    if (Array.isArray(result.originated_contracts)) {
      storageBytes += result.originated_contracts.length * originationSize;
    }
    if (result.paid_storage_size_diff !== undefined) {
      storageBytes += Number(result.paid_storage_size_diff);
    }
    if (
      result.storage_size !== undefined &&
      result.global_address !== undefined
    ) {
      storageBytes += Number(result.storage_size);
    }
  }
  return { consumedMilligas, storageBytes };
};

const simulationContentJson = (content: ManagerContent) =>
  "destination" in content
    ? {
        kind: "transaction",
        source: content.source,
        fee: String(content.fee),
        counter: String(content.counter),
        gas_limit: String(content.gas_limit),
        storage_limit: String(content.storage_limit),
        amount: String(content.amount),
        destination: content.destination,
        ...(content.parameters ? { parameters: content.parameters } : {}),
      }
    : {
        kind: "origination",
        source: content.source,
        fee: String(content.fee),
        counter: String(content.counter),
        gas_limit: String(content.gas_limit),
        storage_limit: String(content.storage_limit),
        balance: String(content.balance),
        script: { code: content.code, storage: content.storage },
      };

const simulationRevealJson = (reveal: RevealContent) => ({
  kind: "reveal",
  source: reveal.source,
  fee: String(reveal.fee),
  counter: String(reveal.counter),
  gas_limit: String(reveal.gas_limit),
  storage_limit: String(reveal.storage_limit),
  public_key: reveal.public_key,
  ...(reveal.proof ? { proof: reveal.proof } : {}),
});

const getRevealProof = (
  signer: NonNativeOperations["signer"],
  publicKey: string
): string | undefined => {
  const proof = signer.type === "secret_key" ? signer.proof : undefined;
  if (publicKeyScheme(publicKey) === "bls" && !proof) {
    throw new CustomError(
      "A proof of possession is required to reveal this BLS account."
    );
  }
  return proof;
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
  if (namedSignature && (!signerScheme || !operations.signer.keyring)) {
    throw new CustomError("Missing keyring key for named-key simulation.");
  }
  if (namedSignature && signerScheme === "bls48") {
    throw new CustomError("Unsupported key scheme for Vienna named-key simulation.");
  }

  const rawOperations: Operation[] =
    operations.type === "proposal"
      ? [
          makeMultisigProposeOperation(
            operations.sender.address as any,
            operations.operations
          ),
        ]
      : operations.operations;
  const needsReveal = !isValidTzaPkh(source);
  let managerKey: unknown;
  if (needsReveal) {
    try {
      managerKey = await tezosToolkit.rpc.getManagerKey(source);
    } catch {
      managerKey = undefined;
    }
  }

  const [context, feeParams, constants] = await Promise.all([
    getViennaChainContext(
      tezosToolkit.rpc as unknown as Parameters<typeof getViennaChainContext>[0],
      source
    ),
    getSimulationFeeParams(tezosToolkit),
    typeof tezosToolkit.rpc.getConstants === "function"
      ? tezosToolkit.rpc.getConstants().catch(() => undefined)
      : Promise.resolve(undefined),
  ]);
  const constantsRecord = (constants ?? {}) as Record<string, unknown>;
  const costPerByte =
    Number(constantsRecord.cost_per_byte) > 0
      ? Number(constantsRecord.cost_per_byte)
      : 250;
  const originationSize =
    Number(constantsRecord.origination_size) > 0
      ? Number(constantsRecord.origination_size)
      : 257;
  const hardGasPerOperation =
    Number(constantsRecord.hard_gas_limit_per_operation) > 0
      ? Number(constantsRecord.hard_gas_limit_per_operation)
      : 1_040_000;
  const hardGasPerBlock =
    Number(constantsRecord.hard_gas_limit_per_block) > 0
      ? Number(constantsRecord.hard_gas_limit_per_block)
      : hardGasPerOperation;
  const hardStoragePerOperation =
    Number(constantsRecord.hard_storage_limit_per_operation) > 0
      ? Number(constantsRecord.hard_storage_limit_per_operation)
      : 60_000;

  let reveal: RevealContent | undefined;
  let revealEstimate: Estimation | undefined;
  if (needsReveal && managerKey === null) {
    const proof = getRevealProof(operations.signer, operations.signer.pk);
    reveal = {
      source,
      fee: VIENNA_REVEAL_OPERATION_LIMITS.fee,
      counter: context.counter,
      gas_limit: VIENNA_REVEAL_OPERATION_LIMITS.gas_limit,
      storage_limit: VIENNA_REVEAL_OPERATION_LIMITS.storage_limit,
      public_key: operations.signer.pk,
      ...(proof ? { proof } : {}),
    };
    revealEstimate = {
      fee: Number(VIENNA_REVEAL_OPERATION_LIMITS.fee),
      gasLimit: Number(VIENNA_REVEAL_OPERATION_LIMITS.gas_limit),
      storageLimit: Number(VIENNA_REVEAL_OPERATION_LIMITS.storage_limit),
    };
  }

  const contentCount = rawOperations.length + (reveal ? 1 : 0);
  const placeholderGasLimit = Math.max(
    1,
    Math.floor(Math.min(hardGasPerOperation, hardGasPerBlock) / contentCount)
  );
  let counter = BigInt(context.counter) + (reveal ? 1n : 0n);
  const contents = rawOperations.map(operation => {
    const content = managerContentOf(
      operation,
      source,
      {
        fee: 0,
        gasLimit: placeholderGasLimit,
        storageLimit: hardStoragePerOperation,
      },
      counter.toString()
    );
    counter += 1n;
    return content;
  });

  const simulationSignature =
    namedSignature && signerScheme
      ? dummyForAuthSignatureJson({
          scheme: signerScheme as ViennaKeyScheme,
          authenticatorHash: keyringAuthenticatorHash(
            operations.signer.keyring!.keys.map(({ name, publicKey }) => ({
              name,
              publicKey,
            }))
          ),
          keyName: selectedKeyName,
        })
      : TZA_PLAIN_SIMULATION_SIGNATURE;
  const simulationContents = [
    ...(reveal ? [simulationRevealJson(reveal)] : []),
    ...contents.map(simulationContentJson),
  ];
  const simulation = await (
    tezosToolkit.rpc as unknown as {
      simulateOperation: (param: unknown) => Promise<unknown>;
    }
  ).simulateOperation({
    operation: {
      branch: context.branch,
      contents: simulationContents,
      signature: simulationSignature,
    },
    chain_id: context.chainId,
  });
  const simulationResponse = Array.isArray(simulation)
    ? simulation[0]
    : simulation;
  if (
    !simulationResponse ||
    !Array.isArray((simulationResponse as { contents?: unknown }).contents)
  ) {
    throw new CustomError(
      "The node returned an invalid simulation response for this operation."
    );
  }
  const resultContents = (simulationResponse as { contents: any[] }).contents;
  const failures = collectPreapplyFailures([simulationResponse]);
  if (failures.length > 0) {
    throw new CustomError(`Operation rejected: ${failures.join("; ")}`);
  }
  if (resultContents.length !== simulationContents.length) {
    throw new CustomError(
      "The simulation response did not match the submitted operation contents."
    );
  }

  const unsignedBytes = encodeManagerContentsUnsignedBytes({
    branch: context.branch,
    reveal,
    contents,
  });
  const signatureBytes = namedSignature
    ? namedOperationSignatureBytes(
        signerScheme as ViennaKeyScheme,
        selectedKeyName
      )
    : signerScheme && signerScheme !== "bls48"
      ? signatureWireBytes(signerScheme)
      : 0;
  assertViennaUnsignedOperationSize(unsignedBytes, signatureBytes);

  const signedSize = unsignedBytes.length + signatureBytes;
  const opSizeShare = Math.ceil(signedSize / Math.max(1, contentCount));
  const transactionResults = resultContents.slice(reveal ? 1 : 0);
  const estimates = transactionResults.map(content => {
    const { consumedMilligas, storageBytes } = getSimulationResultUsage(
      content,
      originationSize
    );
    const gasLimit = Math.min(
      Math.ceil(
        (consumedMilligas + TZA_SIMULATION_GAS_BUFFER_MILLIGAS) / 1000
      ),
      Math.ceil(hardGasPerOperation)
    );
    const storageLimit =
      storageBytes > 0
        ? Math.min(
            storageBytes + TZA_SIMULATION_STORAGE_BUFFER,
            hardStoragePerOperation
          )
        : 0;
    const operationFee =
      gasLimit * feeParams.feePerGasMutez +
      opSizeShare * feeParams.feePerByteMutez;
    const minimalFeeMutez = Math.ceil(
      operationFee + feeParams.minimalFeeMutez
    );
    const suggestedFeeMutez = Math.ceil(
      operationFee + feeParams.minimalFeeMutez * 1.2
    );
    const burnFeeMutez = Math.ceil(storageLimit * costPerByte);
    return {
      fee: Math.max(suggestedFeeMutez, minimalFeeMutez + burnFeeMutez),
      gasLimit,
      storageLimit,
    };
  });

  return {
    ...operations,
    network,
    chainId,
    ...(namedSignature && signerScheme
      ? {
          signingKey: { keyName: selectedKeyName, scheme: signerScheme },
        }
      : {}),
    ...(revealEstimate ? { revealEstimate } : {}),
    estimates,
  };
};

export type NativeMultisigOperationPlan = {
  branch: string;
  chainId: string;
  counter: string;
  protocol: string;
  reveal?: RevealContent;
  contents: ManagerContent[];
  unsignedBytes: string;
  watermarkedBytes: string;
};

/** Watermark of manager operations (0x03). */
const MANAGER_OPERATION_WATERMARK = Uint8Array.of(3);

/**
 * Forges the manager operation of a native multisig with the Vienna encoders,
 * which understand `tza` destinations (Taquito's local forger does not).
 */
export const buildNativeMultisigOperationPlan = async ({
  tezosToolkit,
  sender,
  operations,
  estimates,
  revealEstimate,
}: {
  tezosToolkit: TezosToolkit;
  sender: NativeMultisigAccount;
  operations: Operation[];
  estimates: Estimation[];
  revealEstimate?: Estimation;
}): Promise<NativeMultisigOperationPlan> => {
  if (estimates.length !== operations.length) {
    throw new CustomError("Every operation needs an estimate.");
  }
  const source = sender.address.pkh;
  const rpc = tezosToolkit.rpc;
  const [context, header] = await Promise.all([
    getViennaChainContext(
      rpc as unknown as Parameters<typeof getViennaChainContext>[0],
      source
    ),
    rpc.getBlockHeader(),
  ]);
  let managerKey: unknown;
  try {
    managerKey = await rpc.getManagerKey(source);
  } catch {
    managerKey = undefined;
  }

  let counter = BigInt(context.counter);
  let reveal: RevealContent | undefined;
  if (managerKey === null) {
    if (!revealEstimate) {
      throw new CustomError("The multisig reveal estimate is missing.");
    }
    reveal = {
      source,
      fee: revealEstimate.fee,
      counter: counter.toString(),
      gas_limit: revealEstimate.gasLimit,
      storage_limit: revealEstimate.storageLimit,
      public_key: sender.publicKey,
      ...(sender.proof ? { proof: sender.proof } : {}),
    };
    counter += 1n;
  }
  const contents = operations.map((operation, index) => {
    const content = managerContentOf(
      operation,
      source,
      estimates[index],
      counter.toString()
    );
    counter += 1n;
    return content;
  });
  const unsigned = encodeManagerContentsUnsignedBytes({
    branch: context.branch,
    reveal,
    contents,
  });

  return {
    branch: context.branch,
    chainId: context.chainId,
    counter: context.counter,
    protocol: header.protocol,
    reveal,
    contents,
    unsignedBytes: bytesToHex(unsigned),
    watermarkedBytes: bytesToHex(
      concatBytesList([MANAGER_OPERATION_WATERMARK, unsigned])
    ),
  };
};

const originationStorageMicheline = (
  operation: Extract<Operation, { type: "contract_origination" }>
): OriginationContent["storage"] => {
  if (isValidMichelson(operation.storage)) {
    return operation.storage as OriginationContent["storage"];
  }
  const storageSection = operation.code.find(
    value => "prim" in value && value.prim === "storage"
  );
  const storageType =
    storageSection && "args" in storageSection
      ? storageSection.args?.[0]
      : undefined;
  if (!storageType) {
    throw new CustomError(
      "The origination script does not declare a storage type."
    );
  }
  return new Schema(storageType as any).Encode(operation.storage) as OriginationContent["storage"];
};

const managerContentOf = (
  operation: Operation,
  source: string,
  estimate: Estimation,
  counter: string
): ManagerContent => {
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
    case "contract_origination":
      return {
        source,
        fee: estimate.fee,
        counter,
        gas_limit: estimate.gasLimit,
        storage_limit: estimate.storageLimit,
        balance: "0",
        code: operation.code as unknown as OriginationContent["code"],
        storage: originationStorageMicheline(operation),
      };
    case "delegation":
    case "undelegation":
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
    const content = managerContentOf(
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
  const unsignedBytes = encodeManagerContentsUnsignedBytes({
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
  let originated: string[] = [];
  if (rawOperations.some(operation => operation.type === "contract_origination")) {
    const header = await tezosToolkit.rpc.getBlockHeader();
    const results = await tezosToolkit.rpc.preapplyOperations([
      {
        protocol: header.protocol,
        branch: context.branch,
        contents: contents.map(simulationContentJson),
        signature: forAuthSignatureJson({
          scheme: signing.scheme,
          signature: signed.signature,
          authenticatorHash,
          keyName: signing.keyName,
        }),
      } as any,
    ]);
    if (!Array.isArray(results)) {
      throw new CustomError("The node failed to preapply the operation.");
    }
    const failures = collectPreapplyFailures(results);
    if (failures.length > 0) {
      throw new CustomError(`Operation rejected: ${failures.join("; ")}`);
    }
    originated = collectOriginatedContracts(results);
  }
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
    const proof = getRevealProof(operations.signer, operations.signer.pk);
    reveal = {
      source,
      fee: VIENNA_REVEAL_OPERATION_LIMITS.fee,
      counter: counter.toString(),
      gas_limit: VIENNA_REVEAL_OPERATION_LIMITS.gas_limit,
      storage_limit: VIENNA_REVEAL_OPERATION_LIMITS.storage_limit,
      public_key: operations.signer.pk,
      ...(proof ? { proof } : {}),
    };
    counter += 1n;
  }
  const contents = rawOperations.map((operation, index) => {
    const content = managerContentOf(
      operation,
      source,
      operations.estimates[index],
      counter.toString()
    );
    counter += 1n;
    return content;
  });
  const unsignedBytes = encodeManagerContentsUnsignedBytes({
    branch: context.branch,
    reveal,
    contents,
  });
  const signerScheme = getSignerScheme(operations.signer);
  assertViennaUnsignedOperationSize(
    unsignedBytes,
    signerScheme && signerScheme !== "bls48"
      ? signatureWireBytes(signerScheme)
      : 0
  );
  const signed = await tezosToolkit.signer.sign(
    bytesToHex(unsignedBytes),
    Uint8Array.of(0x03)
  );
  const signedBytes = signed.sbytes;
  assertViennaSignedOperationSize(signedBytes);
  let originated: string[] = [];
  if (rawOperations.some(operation => operation.type === "contract_origination")) {
    const header = await tezosToolkit.rpc.getBlockHeader();
    const results = await tezosToolkit.rpc.preapplyOperations([
      {
        protocol: header.protocol,
        branch: context.branch,
        contents: [
          ...(reveal ? [simulationRevealJson(reveal)] : []),
          ...contents.map(simulationContentJson),
        ],
        signature: signed.prefixSig,
      } as any,
    ]);
    if (!Array.isArray(results)) {
      throw new CustomError("The node failed to preapply the operation.");
    }
    const failures = collectPreapplyFailures(results);
    if (failures.length > 0) {
      throw new CustomError(`Operation rejected: ${failures.join("; ")}`);
    }
    originated = collectOriginatedContracts(results);
  }
  const opHash = await tezosToolkit.rpc.injectOperation(signedBytes);

  return {
    opHash,
    hash: opHash,
    signedBytes,
    getOriginatedContractAddresses: () => originated,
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
