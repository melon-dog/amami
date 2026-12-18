import { CustomError } from "@amami/utils";
import { type MichelsonValue } from "@taquito/local-forging";

import {
  type Bytes,
  type ViennaKeyScheme,
  concatBytesList,
  decodeBlockHash,
  decodeScriptExprHash,
  encodeAccountHashBytes,
} from "./codec";
import {
  encodeBoundedBytes,
  encodeLazyExpr,
  encodeZarith,
} from "./binary";
import { KEYRING_CODE_HASH_BYTES, encodeKeyringStorage } from "./keyring";
import {
  type KeyringSecretEntry,
  buildInitialKeyring,
} from "./keyringBuilder";
import { signForAuthOperation } from "./forAuth";
import { type SecretKeyInput } from "./signing";

const INIT_ACCOUNT_KIND_TAG = 0x74;
const MAX_INIT_ACCOUNT_SALT_BYTES = 32;

export type InitAccountContent = {
  source: string;
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  /** `expr...` script expression hash, or its raw 32 bytes. */
  authenticator_code_hash?: string | Bytes;
  initial_keyring: MichelsonValue;
  salt: Bytes;
};

export const encodeInitAccountContent = (content: InitAccountContent): Bytes => {
  const codeHash =
    content.authenticator_code_hash === undefined
      ? KEYRING_CODE_HASH_BYTES
      : typeof content.authenticator_code_hash === "string"
        ? decodeScriptExprHash(content.authenticator_code_hash)
        : content.authenticator_code_hash;
  if (codeHash.length !== 32) {
    throw new CustomError("Authenticator code hash must be 32 bytes long.");
  }
  return concatBytesList([
    Uint8Array.of(INIT_ACCOUNT_KIND_TAG),
    encodeAccountHashBytes(content.source),
    encodeZarith(content.fee),
    encodeZarith(content.counter),
    encodeZarith(content.gas_limit),
    encodeZarith(content.storage_limit),
    codeHash,
    encodeLazyExpr(content.initial_keyring),
    encodeBoundedBytes(content.salt, MAX_INIT_ACCOUNT_SALT_BYTES),
  ]);
};

export type InitAccountOperationParams = {
  branch: string;
  content: InitAccountContent;
};

export const encodeInitAccountUnsignedBytes = ({
  branch,
  content,
}: InitAccountOperationParams): Bytes =>
  concatBytesList([decodeBlockHash(branch), encodeInitAccountContent(content)]);

export type BuildInitAccountOperationParams = {
  branch: string;
  chainId: string;
  salt: Bytes;
  keys: KeyringSecretEntry[];
  fee: string | number | bigint;
  counter: string | number | bigint;
  gas_limit: string | number | bigint;
  storage_limit: string | number | bigint;
  signer?: {
    scheme: ViennaKeyScheme;
    secretKey: SecretKeyInput;
    keyName: string;
  };
};

/**
 * Builds a complete offline `Init_account` operation: derives the counterfactual
 * `tza` address, proves every keyring key, encodes the unsigned operation and
 * optionally signs it with a keyring key (`default` by default).
 */
export const buildInitAccountOperation = async ({
  branch,
  chainId,
  salt,
  keys,
  fee,
  counter,
  gas_limit,
  storage_limit,
  signer,
}: BuildInitAccountOperationParams) => {
  const initialKeyring = await buildInitialKeyring({ chainId, salt, keys });
  const storage = encodeKeyringStorage(
    keys.map(({ name, publicKey }) => ({ name, publicKey }))
  );
  const unsignedBytes = encodeInitAccountUnsignedBytes({
    branch,
    content: {
      source: initialKeyring.address,
      fee,
      counter,
      gas_limit,
      storage_limit,
      authenticator_code_hash: KEYRING_CODE_HASH_BYTES,
      initial_keyring: initialKeyring.micheline,
      salt,
    },
  });
  const signed = signer
    ? await signForAuthOperation({
        unsignedBytes,
        chainId,
        authenticatorHash: storage.authenticatorHash,
        keyName: signer.keyName,
        scheme: signer.scheme,
        secretKey: signer.secretKey,
      })
    : undefined;
  return {
    ...initialKeyring,
    authenticatorHash: storage.authenticatorHash,
    unsignedBytes,
    signed,
  };
};
