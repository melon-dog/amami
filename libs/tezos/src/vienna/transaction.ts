import { type MichelsonValue } from "@taquito/local-forging";
import { CustomError } from "@amami/utils";

import {
  type Bytes,
  concatBytesList,
  decodeBlockHash,
  decodeSignatureRaw,
  encodeAccountHashBytes,
  encodePublicKeyBytes,
  publicKeyScheme,
} from "./codec";
import {
  type OperationParameters,
  encodeContractDestination,
  encodeLazyExpr,
  encodeOptionalParameters,
  encodeZarith,
} from "./binary";

export const REVEAL_KIND_TAG = 0x6b;
export const TRANSACTION_KIND_TAG = 0x6c;
export const ORIGINATION_KIND_TAG = 0x6d;

export type RevealContent = {
  source: string;
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  public_key: string;
  /** BLS proof of possession required when revealing a BLS manager key. */
  proof?: string;
};

const encodeRevealProof = (proof: string): Bytes => {
  const signature = decodeSignatureRaw("bls", proof);
  const length = Uint8Array.of(
    (signature.length >>> 24) & 0xff,
    (signature.length >>> 16) & 0xff,
    (signature.length >>> 8) & 0xff,
    signature.length & 0xff
  );
  return concatBytesList([Uint8Array.of(0xff), length, signature]);
};

export const encodeRevealContent = (content: RevealContent): Bytes => {
  const scheme = publicKeyScheme(content.public_key);
  if (scheme === "bls" && !content.proof) {
    throw new CustomError("A BLS reveal requires a proof of possession.");
  }
  if (scheme !== "bls" && content.proof) {
    throw new CustomError("Only BLS reveals can include a proof of possession.");
  }
  return concatBytesList([
    Uint8Array.of(REVEAL_KIND_TAG),
    encodeAccountHashBytes(content.source),
    encodeZarith(content.fee),
    encodeZarith(content.counter),
    encodeZarith(content.gas_limit),
    encodeZarith(content.storage_limit),
    encodePublicKeyBytes(content.public_key),
    // Vienna Reveal carries an optional proof; classic keys reveal without one.
    scheme === "bls" && content.proof
      ? encodeRevealProof(content.proof)
      : Uint8Array.of(0),
  ]);
};

export type TransactionContent = {
  source: string;
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  amount: string | number | bigint;
  destination: string;
  parameters?: OperationParameters;
};

export const encodeTransactionContent = (content: TransactionContent): Bytes =>
  concatBytesList([
    Uint8Array.of(TRANSACTION_KIND_TAG),
    encodeAccountHashBytes(content.source),
    encodeZarith(content.fee),
    encodeZarith(content.counter),
    encodeZarith(content.gas_limit),
    encodeZarith(content.storage_limit),
    encodeZarith(content.amount),
    encodeContractDestination(content.destination),
    encodeOptionalParameters(content.parameters),
  ]);

export type OriginationContent = {
  source: string;
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  balance: string | number | bigint;
  delegate?: string;
  code: MichelsonValue;
  storage: MichelsonValue;
};

export const encodeOriginationContent = (
  content: OriginationContent
): Bytes =>
  concatBytesList([
    Uint8Array.of(ORIGINATION_KIND_TAG),
    encodeAccountHashBytes(content.source),
    encodeZarith(content.fee),
    encodeZarith(content.counter),
    encodeZarith(content.gas_limit),
    encodeZarith(content.storage_limit),
    encodeZarith(content.balance),
    content.delegate
      ? concatBytesList([
          Uint8Array.of(0xff),
          encodeAccountHashBytes(content.delegate),
        ])
      : Uint8Array.of(0),
    encodeLazyExpr(content.code),
    encodeLazyExpr(content.storage),
  ]);

export type ManagerContent = TransactionContent | OriginationContent;

const encodeManagerContent = (content: ManagerContent): Bytes =>
  "destination" in content
    ? encodeTransactionContent(content)
    : encodeOriginationContent(content);

/** Unsigned bytes for mixed transaction/origination manager contents, optionally preceded by a Reveal. */
export const encodeManagerContentsUnsignedBytes = ({
  branch,
  reveal,
  contents,
}: {
  branch: string;
  reveal?: RevealContent;
  contents: ManagerContent[];
}): Bytes =>
  concatBytesList([
    decodeBlockHash(branch),
    ...(reveal ? [encodeRevealContent(reveal)] : []),
    ...contents.map(encodeManagerContent),
  ]);

export type TransactionOperationParams = {
  branch: string;
  content: TransactionContent;
};

export const encodeTransactionUnsignedBytes = ({
  branch,
  content,
}: TransactionOperationParams): Bytes =>
  concatBytesList([decodeBlockHash(branch), encodeTransactionContent(content)]);

/** Unsigned operation bytes for transactions, optionally preceded by a Reveal. */
export const encodeTransactionsWithRevealUnsignedBytes = ({
  branch,
  reveal,
  contents,
}: {
  branch: string;
  reveal?: RevealContent;
  contents: TransactionContent[];
}): Bytes =>
  concatBytesList([
    decodeBlockHash(branch),
    ...(reveal ? [encodeRevealContent(reveal)] : []),
    ...contents.map(encodeTransactionContent),
  ]);

/** Unsigned operation bytes containing several transaction contents in order. */
export const encodeTransactionsUnsignedBytes = ({
  branch,
  contents,
}: {
  branch: string;
  contents: TransactionContent[];
}): Bytes =>
  concatBytesList([
    decodeBlockHash(branch),
    ...contents.map(encodeTransactionContent),
  ]);

export type SelfCallParams = {
  branch: string;
  source: string;
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  entrypoint: string;
  parameter: OperationParameters["value"];
};

/** Binary unsigned bytes of a stateful account's self-transaction to its authenticator. */
export const encodeKeyringSelfCallUnsignedBytes = ({
  branch,
  source,
  fee,
  counter,
  gas_limit,
  storage_limit,
  entrypoint,
  parameter,
}: SelfCallParams): Bytes =>
  encodeTransactionUnsignedBytes({
    branch,
    content: {
      source,
      fee,
      counter,
      gas_limit,
      storage_limit,
      amount: 0,
      destination: source,
      parameters: { entrypoint, value: parameter },
    },
  });

/** Maximum size of a signed manager operation in Vienna (V027): 64 KiB. */
export const MAX_VIENNA_OPERATION_BYTES = 64 * 1024;

const assertOperationSize = (size: number): void => {
  if (size > MAX_VIENNA_OPERATION_BYTES) {
    throw new CustomError(
      `The signed operation is ${size} bytes, exceeding the V027 ${MAX_VIENNA_OPERATION_BYTES}-byte limit.`
    );
  }
};

/** Reject an unsigned operation whose encoded size plus its signature exceeds 64 KiB. */
export const assertViennaUnsignedOperationSize = (
  unsignedBytes: Bytes,
  signatureBytes: number
): void => {
  assertOperationSize(unsignedBytes.length + signatureBytes);
};

/** Reject an already signed encoded operation (bytes or hex) exceeding 64 KiB. */
export const assertViennaSignedOperationSize = (
  signedBytes: Bytes | string
): void => {
  assertOperationSize(
    typeof signedBytes === "string"
      ? Math.ceil(signedBytes.length / 2)
      : signedBytes.length
  );
};
