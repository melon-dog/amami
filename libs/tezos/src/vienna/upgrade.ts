import { type MichelsonValue, valueEncoder } from "@taquito/local-forging";
import { CustomError } from "@amami/utils";

import { verifyBlsPossessionProof } from "../bls";
import {
  type Bytes,
  type ViennaKeyScheme,
  concatBytesList,
  decodeBlockHash,
  encodeSignatureRaw,
  hexToBytes,
  publicKeyScheme,
} from "./codec";
import { signKeyringProof } from "./keyringProof";
import {
  type SecretKeyInput,
  signBlsPossessionProof,
  signViennaBytes,
} from "./signing";
import {
  encodeRevealContent,
  encodeTransactionContent,
  encodeTransactionUnsignedBytes,
} from "./transaction";

export type UpgradeAcknowledgmentParams = {
  account: string;
  chainId: string;
  rescuePublicKey: string;
};

export const upgradeAcknowledgmentStatement = ({
  account,
  chainId,
  rescuePublicKey,
}: UpgradeAcknowledgmentParams): string =>
  `Tezos: upgrade account ${account} on chain ${chainId} to a stateful account with rescue key ${rescuePublicKey}. The rescue key cannot recover a lost key. It can be used to recover the funds of this account if the network deprecates an insecure signature scheme.`;

/**
 * `pack` from Octez `Upgrader.acknowledgment_bytes`:
 * `\x05 || Script.expr_encoding (Micheline.String statement)`.
 */
export const encodeUpgradeAcknowledgmentBytes = (
  params: UpgradeAcknowledgmentParams
): Bytes => {
  const statement = upgradeAcknowledgmentStatement(params);
  const encodedExpression = hexToBytes(
    valueEncoder({ string: statement } satisfies MichelsonValue)
  );
  return concatBytesList([Uint8Array.of(0x05), encodedExpression]);
};

export type UpgradeParameterParams = {
  rescuePublicKey: string;
  rescueProof: string;
  acknowledgmentSignature: string;
};

export const upgradeParameterMicheline = ({
  rescuePublicKey,
  rescueProof,
  acknowledgmentSignature,
}: UpgradeParameterParams): MichelsonValue => ({
  prim: "Pair",
  args: [
    { string: rescuePublicKey },
    {
      prim: "Pair",
      args: [{ string: rescueProof }, { string: acknowledgmentSignature }],
    },
  ],
});

/** Michelson text accepted by the `%upgrade` parameter of the upgrader contract. */
export const upgradeParameterString = ({
  rescuePublicKey,
  rescueProof,
  acknowledgmentSignature,
}: UpgradeParameterParams): string =>
  `Pair "${rescuePublicKey}" (Pair "${rescueProof}" "${acknowledgmentSignature}")`;

export type SignUpgradeAcknowledgmentParams = UpgradeAcknowledgmentParams & {
  scheme: ViennaKeyScheme;
  secretKey: SecretKeyInput;
};

export const signUpgradeAcknowledgment = async ({
  account,
  chainId,
  rescuePublicKey,
  scheme,
  secretKey,
}: SignUpgradeAcknowledgmentParams) => {
  const acknowledgmentBytes = encodeUpgradeAcknowledgmentBytes({
    account,
    chainId,
    rescuePublicKey,
  });
  const acknowledgmentSignature = await signViennaBytes(
    scheme,
    secretKey,
    acknowledgmentBytes
  );
  return {
    acknowledgmentBytes,
    acknowledgmentSignature,
    acknowledgmentSignatureEncoded: encodeSignatureRaw(scheme, acknowledgmentSignature),
  };
};

export type UpgradeRevealParams = {
  publicKey: string;
  fee: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  /** BLS proof of possession; generated from the acknowledgment key when omitted. */
  proof?: string;
};

export type UpgradeUnsignedParams = UpgradeParameterParams & {
  branch: string;
  account: string;
  upgrader: string;
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  /**
   * Prepends a Reveal operation in the same batch. The account must be
   * revealed before the upgrader executes; `counter` is then the Reveal
   * counter and the upgrade transaction uses the next counter.
   */
  reveal?: UpgradeRevealParams;
};

export const encodeUpgradeUnsignedBytes = ({
  branch,
  account,
  upgrader,
  fee,
  counter,
  gas_limit,
  storage_limit,
  rescuePublicKey,
  rescueProof,
  acknowledgmentSignature,
  reveal,
}: UpgradeUnsignedParams): Bytes => {
  const transaction = {
    source: account,
    fee,
    counter: reveal ? BigInt(counter) + 1n : counter,
    gas_limit,
    storage_limit,
    amount: 0,
    destination: upgrader,
    parameters: {
      entrypoint: "upgrade",
      value: upgradeParameterMicheline({
        rescuePublicKey,
        rescueProof,
        acknowledgmentSignature,
      }),
    },
  };
  if (!reveal) {
    return encodeTransactionUnsignedBytes({ branch, content: transaction });
  }
  return concatBytesList([
    decodeBlockHash(branch),
    encodeRevealContent({
      source: account,
      fee: reveal.fee,
      counter,
      gas_limit: reveal.gas_limit,
      storage_limit: reveal.storage_limit,
      public_key: reveal.publicKey,
      ...(reveal.proof ? { proof: reveal.proof } : {}),
    }),
    encodeTransactionContent(transaction),
  ]);
};

export type BuildUpgradeOperationParams = {
  chainId: string;
  account: string;
  upgrader: string;
  branch: string;
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  reveal?: UpgradeRevealParams;
  rescueKey: {
    publicKey: string;
    secretKey: SecretKeyInput;
  };
  acknowledgmentKey: {
    scheme: ViennaKeyScheme;
    secretKey: SecretKeyInput;
  };
};

const resolveRevealProof = async (
  reveal: UpgradeRevealParams | undefined,
  acknowledgmentKey: {
    scheme: ViennaKeyScheme;
    secretKey: SecretKeyInput;
  }
): Promise<UpgradeRevealParams | undefined> => {
  if (!reveal || publicKeyScheme(reveal.publicKey) !== "bls") {
    return reveal;
  }
  if (acknowledgmentKey.scheme !== "bls") {
    throw new CustomError("A BLS reveal must be signed by the BLS account key.");
  }
  const proof =
    reveal.proof ??
    (await signBlsPossessionProof(reveal.publicKey, acknowledgmentKey.secretKey));
  if (!verifyBlsPossessionProof(reveal.publicKey, proof)) {
    throw new CustomError(
      "The reveal proof of possession is invalid for this account."
    );
  }
  return { ...reveal, proof };
};

/**
 * Builds the complete offline material for upgrading an implicit account via
 * the upgrader contract: rescue-key proof of possession, packed acknowledgment
 * statement signature and the unsigned transaction bytes.
 */
export const buildUpgradeOperation = async ({
  chainId,
  account,
  upgrader,
  branch,
  fee,
  counter,
  gas_limit,
  storage_limit,
  reveal,
  rescueKey,
  acknowledgmentKey,
}: BuildUpgradeOperationParams) => {
  if (publicKeyScheme(rescueKey.publicKey) !== "slh-dsa-sha2-128s") {
    throw new CustomError("The rescue key must be an SLH-DSA-SHA2-128s key.");
  }
  const rescueProofBytes = await signKeyringProof({
    scheme: "slh-dsa-sha2-128s",
    secretKey: rescueKey.secretKey,
    chainId,
    source: account,
    publicKey: rescueKey.publicKey,
  });
  const rescueProof = encodeSignatureRaw("slh-dsa-sha2-128s", rescueProofBytes);
  const acknowledgment = await signUpgradeAcknowledgment({
    account,
    chainId,
    rescuePublicKey: rescueKey.publicKey,
    scheme: acknowledgmentKey.scheme,
    secretKey: acknowledgmentKey.secretKey,
  });
  const parameterParams = {
    rescuePublicKey: rescueKey.publicKey,
    rescueProof,
    acknowledgmentSignature: acknowledgment.acknowledgmentSignatureEncoded,
  };
  const parameter = upgradeParameterMicheline(parameterParams);
  const parameterString = upgradeParameterString(parameterParams);
  const resolvedReveal = await resolveRevealProof(reveal, acknowledgmentKey);
  const unsignedBytes = encodeUpgradeUnsignedBytes({
    branch,
    account,
    upgrader,
    fee,
    counter,
    gas_limit,
    storage_limit,
    reveal: resolvedReveal,
    ...parameterParams,
  });
  return {
    rescueProof,
    rescueProofBytes,
    ...acknowledgment,
    parameter,
    parameterString,
    unsignedBytes,
  };
};
