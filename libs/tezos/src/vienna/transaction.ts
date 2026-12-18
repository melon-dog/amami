import {
  type Bytes,
  concatBytesList,
  decodeBlockHash,
  encodeAccountHashBytes,
  encodePublicKeyBytes,
} from "./codec";
import {
  type OperationParameters,
  encodeContractDestination,
  encodeOptionalParameters,
  encodeZarith,
} from "./binary";

export const REVEAL_KIND_TAG = 0x6b;
export const TRANSACTION_KIND_TAG = 0x6c;

export type RevealContent = {
  source: string;
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  public_key: string;
};

export const encodeRevealContent = (content: RevealContent): Bytes =>
  concatBytesList([
    Uint8Array.of(REVEAL_KIND_TAG),
    encodeAccountHashBytes(content.source),
    encodeZarith(content.fee),
    encodeZarith(content.counter),
    encodeZarith(content.gas_limit),
    encodeZarith(content.storage_limit),
    encodePublicKeyBytes(content.public_key),
    // Vienna Reveal carries an optional proof; classic keys reveal without one.
    Uint8Array.of(0),
  ]);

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
