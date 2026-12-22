import {
  type Network,
  aggregateBlsProofs,
  aggregateBlsSignatures,
  encodeBlsSignedOperation,
  generateHash,
  signBlsMessage,
  verifyBlsOperationSignature,
} from "@amami/tezos";
import { LocalForger } from "@taquito/local-forging";
import { OpKind, type OperationContents } from "@taquito/rpc";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";

import { type AccountOperations, type EstimatedAccountOperations } from "./AccountOperations";
import {
  type NativeMultisigAccount,
  type NativeMultisigDecodedOperation,
  type NativeMultisigDecodedSigningRequest,
  type NativeMultisigPendingOperation,
  type NativeMultisigSigningRequest,
} from "./NativeMultisigTypes";
import { type ImplicitAccount } from "./Account";
import { buildNativeMultisigOperationPlan, estimateTzaOperations } from "./viennaExecution";

type NativeOperations = Extract<AccountOperations, { type: "native_multisig" }>;

const getDetachedToolkit = (network: Network) => new TezosToolkit(network.rpcUrl);

export const estimateNativeMultisig = async (
  operations: NativeOperations,
  network: Network
): Promise<EstimatedAccountOperations> => {
  const toolkit = getDetachedToolkit(network);
  const chainId = await toolkit.rpc.getChainId();
  const sender = operations.sender;
  // The aggregate BLS key stands in for the signer so the shared Vienna
  // estimation (which knows tza destinations) can simulate the operation.
  const aggregateSigner: ImplicitAccount = {
    type: "secret_key",
    curve: "bls",
    label: sender.label,
    address: sender.address,
    pk: sender.publicKey,
    ...(sender.proof ? { proof: sender.proof } : {}),
  };
  const estimated = await estimateTzaOperations(
    {
      type: "implicit",
      sender: aggregateSigner,
      signer: aggregateSigner,
      operations: operations.operations,
    },
    network,
    toolkit,
    chainId
  );

  return {
    ...operations,
    network,
    chainId,
    estimates: estimated.estimates,
    ...(estimated.revealEstimate
      ? { revealEstimate: estimated.revealEstimate }
      : {}),
  };
};

export const createNativeMultisigProposal = async (
  operations: EstimatedAccountOperations,
  network: Network
): Promise<NativeMultisigPendingOperation> => {
  if (operations.type !== "native_multisig") {
    throw new CustomError("Only native multisig operations can create a signing request");
  }

  const toolkit = getDetachedToolkit(network);
  const plan = await buildNativeMultisigOperationPlan({
    tezosToolkit: toolkit,
    sender: operations.sender,
    operations: operations.operations,
    estimates: operations.estimates,
    ...(operations.revealEstimate
      ? { revealEstimate: operations.revealEstimate }
      : {}),
  });
  const chainId = operations.chainId ?? plan.chainId;
  const createdAt = Date.now();

  let expiresAt: number;
  try {
    const constants = await toolkit.rpc.getConstants({ block: "head" });
    const ttl = constants.max_operations_time_to_live;
    const delay = constants.minimal_block_delay;
    if (ttl === undefined || delay === undefined) {
      throw new Error("Missing TTL constants");
    }
    expiresAt = createdAt + Number(delay) * ttl * 1000;
    if (!Number.isFinite(expiresAt) || expiresAt <= createdAt) {
      throw new Error("Invalid TTL constants");
    }
  } catch {
    throw new CustomError("Could not determine the signing request expiry from the node");
  }

  return {
    id: generateHash().slice(0, 12),
    multisigAddress: operations.sender.address.pkh,
    networkName: network.name,
    operations: operations.operations,
    estimates: operations.estimates,
    revealEstimate: operations.revealEstimate,
    unsignedBytes: plan.unsignedBytes,
    watermarkedBytes: plan.watermarkedBytes,
    branch: plan.branch,
    counter: Number(plan.counter),
    protocol: plan.protocol,
    chainId,
    createdAt,
    expiresAt,
    signatureShares: [],
    wizardStage: "share-request",
  };
};

export const signNativeMultisigProposal = async (
  secretKey: string,
  proposal: NativeMultisigPendingOperation
): Promise<string> => signBlsMessage(secretKey, proposal.watermarkedBytes);

export const aggregateNativeMultisigSignature = async (
  account: NativeMultisigAccount,
  proposal: NativeMultisigPendingOperation,
  network: Network
): Promise<string> =>
  aggregateBlsSignatures(
    account.publicKey,
    proposal.watermarkedBytes,
    proposal.signatureShares.map(({ signature }) => signature),
    network
  );

export const aggregateNativeMultisigProof = async (
  account: NativeMultisigAccount,
  proofFragments: string[],
  network: Network
): Promise<string> => aggregateBlsProofs(account.publicKey, proofFragments, network);

const isNativeMultisigDecodedOperation = (
  content: OperationContents
): content is NativeMultisigDecodedOperation =>
  content.kind === OpKind.TRANSACTION ||
  content.kind === OpKind.DELEGATION ||
  content.kind === OpKind.REVEAL;

export const decodeNativeMultisigSigningRequest = async (
  request: NativeMultisigSigningRequest
): Promise<NativeMultisigDecodedSigningRequest> => {
  const forger = new LocalForger();
  let decoded;

  // Known limitation: Taquito's local-forging decoder only knows the classic
  // account-hash tags (tz1-tz5), so a `tza` destination forged as
  // `00 ff <hash20>` cannot be parsed here. Local coordinator flows do not use
  // this decoder; importing a shared signing request with a tza destination
  // fails with the generic message below. Fix with our own Vienna operation
  // decoder (see libs/tezos/src/vienna) or when Taquito supports the prefix.
  try {
    decoded = await forger.parse(request.unsignedBytes);
  } catch {
    throw new CustomError("The signing request contains invalid operation bytes");
  }

  const forged = await forger.forge(decoded).catch(() => undefined);
  if (
    !forged ||
    forged.toLowerCase() !== request.unsignedBytes.toLowerCase() ||
    !Array.isArray(decoded.contents) ||
    decoded.contents.length === 0
  ) {
    throw new CustomError("The signing request contains invalid operation bytes");
  }

  const contents: NativeMultisigDecodedOperation[] = [];
  for (const content of decoded.contents) {
    if (!isNativeMultisigDecodedOperation(content)) {
      throw new CustomError(
        `Unsupported operation kind in signing request: ${content.kind}`
      );
    }
    if (content.source !== request.multisigAddress) {
      throw new CustomError("The signing request contains an operation from another account");
    }
    if (
      content.kind === OpKind.REVEAL &&
      content.public_key !== request.multisigPublicKey
    ) {
      throw new CustomError("The reveal public key does not match the multisig account");
    }
    contents.push(content);
  }

  const revealIndices = contents.flatMap((content, index) =>
    content.kind === OpKind.REVEAL ? [index] : []
  );
  if (revealIndices.length > 1) {
    throw new CustomError("The signing request contains more than one reveal operation");
  }
  if (revealIndices.length === 1 && revealIndices[0] !== 0) {
    throw new CustomError("The reveal operation must be the first operation in the signing request");
  }

  return {
    ...request,
    branch: decoded.branch,
    contents,
    totalFee: contents.reduce((total, content) => total + Number(content.fee), 0),
  };
};

export const injectNativeMultisigProposal = async (
  account: NativeMultisigAccount,
  proposal: NativeMultisigPendingOperation,
  aggregateSignature: string,
  network: Network
): Promise<string> => {
  if (
    !verifyBlsOperationSignature(
      proposal.watermarkedBytes,
      account.publicKey,
      aggregateSignature
    )
  ) {
    throw new CustomError("The aggregated signature is not valid for this multisig account");
  }

  const toolkit = new TezosToolkit(network.rpcUrl);
  if (proposal.chainId) {
    const chainId = await toolkit.rpc.getChainId();
    if (chainId !== proposal.chainId) {
      throw new CustomError(
        "The network changed after this request was estimated. Please review and sign again."
      );
    }
  }

  const signedBytes = encodeBlsSignedOperation(
    proposal.unsignedBytes,
    aggregateSignature
  );

  return toolkit.rpc.injectOperation(signedBytes);
};
