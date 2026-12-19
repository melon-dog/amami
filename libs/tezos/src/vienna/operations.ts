import { type Keyring } from "@amami/pq-crypto";
import { type RpcClientInterface } from "@taquito/rpc";
import { CustomError } from "@amami/utils";

import { isValidTzaPkh } from "../Address";
import {
  fetchRpcJson,
  getRpcContractCounter,
  getRpcKeyringState,
  getRpcUpgraderAddress,
} from "../fetch";

import {
  type Bytes,
  type ViennaKeyScheme,
  bytesToHex,
} from "./codec";
import { signForAuthOperation } from "./forAuth";
import { buildInitAccountOperation } from "./initAccount";
import {
  deriveTzaAddress,
  keyringAuthenticatorHash,
  keyringRemoveKeyParameterMicheline,
} from "./keyring";
import {
  type KeyringSecretEntry,
  buildAddKeyParameter,
  buildSetKeysParameter,
} from "./keyringBuilder";
import { type SecretKeyInput, signPlainOperation } from "./signing";
import { encodeKeyringSelfCallUnsignedBytes } from "./transaction";
import { type UpgradeRevealParams, buildUpgradeOperation } from "./upgrade";

export type ViennaRpc = Pick<
  RpcClientInterface,
  "getBlockHeader" | "getChainId" | "getContract" | "getRpcUrl" | "injectOperation"
> & {
  /** RPC returns `null` for an unrevealed implicit account. */
  getManagerKey(address: string): Promise<string | { key: string } | null>;
};

export type ViennaOperationLimits = {
  fee: string;
  gas_limit: string;
  storage_limit: string;
};

export const VIENNA_ACCOUNT_OPERATION_LIMITS: ViennaOperationLimits = {
  // Covers the 1,000,000 gas limit plus the rescue proof embedded in Michelson
  // parameters (SLH-DSA proof text is larger than 10 KB in the operation).
  fee: "200000",
  gas_limit: "1000000",
  storage_limit: "60000",
};

/** Limits for the optional Reveal batched before an upgrade transaction. */
export const VIENNA_REVEAL_OPERATION_LIMITS: ViennaOperationLimits = {
  fee: "10000",
  gas_limit: "10000",
  storage_limit: "0",
};

export type ViennaChainContext = {
  branch: string;
  chainId: string;
  /** Counter to use for the next manager operation of the source. */
  counter: string;
};

const isNotFoundRpcError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "status" in error &&
  (error as { status?: unknown }).status === 404;

const getCurrentContractCounter = async (
  rpc: ViennaRpc,
  source: string
): Promise<string> => {
  try {
    const contract = await rpc.getContract(source);
    return contract.counter ?? "0";
  } catch (error) {
    // Taquito 25.2 rejects tza addresses in getContract; read the counter from
    // the RPC directly for stateful accounts so operations use the real nonce.
    if (isValidTzaPkh(source)) {
      return getRpcContractCounter(rpc.getRpcUrl(), source);
    }
    if (isNotFoundRpcError(error)) {
      return "0";
    }
    throw error;
  }
};

export const getViennaChainContext = async (
  rpc: ViennaRpc,
  source: string
): Promise<ViennaChainContext> => {
  const [header, chainId, currentCounter] = await Promise.all([
    rpc.getBlockHeader(),
    rpc.getChainId(),
    getCurrentContractCounter(rpc, source),
  ]);
  return {
    branch: header.hash,
    chainId,
    counter: (BigInt(currentCounter) + 1n).toString(),
  };
};

const sleep = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

const collectOperationFailures = (operation: unknown): string[] => {
  if (typeof operation !== "object" || operation === null) {
    return [];
  }
  const contents = (operation as { contents?: unknown }).contents;
  if (!Array.isArray(contents)) {
    return [];
  }
  const failures: string[] = [];
  const inspect = (result: any) => {
    if (
      result &&
      typeof result === "object" &&
      typeof result.status === "string" &&
      result.status !== "applied"
    ) {
      failures.push(JSON.stringify(result.errors ?? result));
    }
  };
  for (const content of contents) {
    const metadata = (content as { metadata?: any } | null)?.metadata;
    inspect(metadata?.operation_result);
    if (Array.isArray(metadata?.internal_operation_results)) {
      for (const internal of metadata.internal_operation_results) {
        inspect(internal?.result);
      }
    }
  }
  return failures;
};

export type WaitForViennaOperationOptions = {
  timeoutMs?: number;
  pollIntervalMs?: number;
};

/**
 * Polls blocks until the operation is included, then verifies that every
 * manager content in the operation was applied.
 */
export const waitForViennaOperation = async (
  rpc: ViennaRpc,
  opHash: string,
  { timeoutMs = 120_000, pollIntervalMs = 2_000 }: WaitForViennaOperationOptions = {}
): Promise<void> => {
  const rpcUrl = rpc.getRpcUrl().replace(/\/+$/, "");
  const deadline = Date.now() + timeoutMs;
  let nextLevel: number | undefined;

  for (;;) {
    const header = await rpc.getBlockHeader();
    if (typeof header.level !== "number") {
      throw new CustomError("RPC block header did not include a level.");
    }
    const headLevel = header.level;
    if (nextLevel === undefined) {
      nextLevel = Math.max(1, headLevel - 2);
    }

    for (let level = nextLevel; level <= headLevel; level++) {
      const passes = await fetchRpcJson(
        `${rpcUrl}/chains/main/blocks/${level}/operations`
      );
      if (!Array.isArray(passes)) {
        continue;
      }
      for (const pass of passes) {
        if (!Array.isArray(pass)) {
          continue;
        }
        for (const operation of pass) {
          if (
            typeof operation !== "object" ||
            operation === null ||
            (operation as { hash?: unknown }).hash !== opHash
          ) {
            continue;
          }
          const failures = collectOperationFailures(operation);
          if (failures.length > 0) {
            throw new CustomError(
              `Operation ${opHash} was included but failed: ${failures.join("; ")}`
            );
          }
          return;
        }
      }
    }

    nextLevel = headLevel + 1;
    if (Date.now() >= deadline) {
      throw new CustomError(
        `Timed out waiting for operation ${opHash} to be included.`
      );
    }
    await sleep(pollIntervalMs);
  }
};

const resolveLimits = (
  limits?: Partial<ViennaOperationLimits>
): ViennaOperationLimits => ({ ...VIENNA_ACCOUNT_OPERATION_LIMITS, ...limits });

export type SubmitInitAccountParams = {
  rpc: ViennaRpc;
  keys: KeyringSecretEntry[];
  salt: Bytes;
  limits?: Partial<ViennaOperationLimits>;
};

export const submitInitAccountOperation = async ({
  rpc,
  keys,
  salt,
  limits,
}: SubmitInitAccountParams) => {
  const defaultKey = keys.find(key => key.name === "default");
  if (!defaultKey) {
    throw new CustomError('A keyring must contain a key named "default".');
  }
  const address = deriveTzaAddress(
    keys.map(({ name, publicKey }) => ({ name, publicKey })),
    salt
  );
  const context = await getViennaChainContext(rpc, address);
  const operationLimits = resolveLimits(limits);
  const built = await buildInitAccountOperation({
    branch: context.branch,
    chainId: context.chainId,
    salt,
    keys,
    fee: operationLimits.fee,
    counter: context.counter,
    gas_limit: operationLimits.gas_limit,
    storage_limit: operationLimits.storage_limit,
    signer: {
      scheme: defaultKey.scheme as ViennaKeyScheme,
      secretKey: defaultKey.secretKey,
      keyName: "default",
    },
  });
  if (!built.signed) {
    throw new CustomError("Failed to sign the Init_account operation.");
  }
  const opHash = await rpc.injectOperation(
    bytesToHex(built.signed.signedOperationBytes)
  );
  return { ...built, signed: built.signed, opHash };
};

export type SubmitUpgradeAccountParams = {
  rpc: ViennaRpc;
  account: string;
  /**
   * Revealed public key to include in a batched Reveal when needed. BLS keys
   * derive their proof of possession from `acknowledgmentKey`.
   */
  publicKey?: string;
  rescueKey: {
    publicKey: string;
    secretKey: SecretKeyInput;
  };
  acknowledgmentKey: {
    scheme: ViennaKeyScheme;
    secretKey: SecretKeyInput;
  };
  upgrader?: string;
  limits?: Partial<ViennaOperationLimits>;
};

export const submitUpgradeAccountOperation = async ({
  rpc,
  account,
  publicKey,
  rescueKey,
  acknowledgmentKey,
  upgrader,
  limits,
}: SubmitUpgradeAccountParams) => {
  const [context, managerKey, upgraderAddress] = await Promise.all([
    getViennaChainContext(rpc, account),
    rpc.getManagerKey(account),
    upgrader ? Promise.resolve(upgrader) : getRpcUpgraderAddress(rpc.getRpcUrl()),
  ]);
  const operationLimits = resolveLimits(limits);
  const needsReveal = managerKey === null;
  let reveal: UpgradeRevealParams | undefined;
  if (needsReveal) {
    if (!publicKey) {
      throw new CustomError(
        "The account is not revealed: its public key is required to upgrade it."
      );
    }
    reveal = { publicKey, ...VIENNA_REVEAL_OPERATION_LIMITS };
  }
  const built = await buildUpgradeOperation({
    chainId: context.chainId,
    account,
    upgrader: upgraderAddress,
    branch: context.branch,
    fee: operationLimits.fee,
    counter: context.counter,
    gas_limit: operationLimits.gas_limit,
    storage_limit: operationLimits.storage_limit,
    reveal,
    rescueKey,
    acknowledgmentKey,
  });
  const outerSignature = await signPlainOperation({
    unsignedBytes: built.unsignedBytes,
    scheme: acknowledgmentKey.scheme,
    secretKey: acknowledgmentKey.secretKey,
  });
  const opHash = await rpc.injectOperation(
    bytesToHex(outerSignature.signedOperationBytes)
  );
  return { ...built, ...outerSignature, opHash };
};

export type KeyringChange =
  | { kind: "add_key"; key: KeyringSecretEntry }
  | { kind: "remove_key"; keyName: string }
  | { kind: "set_keys"; keys: KeyringSecretEntry[] };

export type SubmitKeyringChangeParams = {
  rpc: ViennaRpc;
  source: string;
  keyring: Keyring;
  signer: {
    keyName: string;
    scheme: ViennaKeyScheme;
    secretKey: SecretKeyInput;
  };
  change: KeyringChange;
  limits?: Partial<ViennaOperationLimits>;
};

export const submitKeyringChangeOperation = async ({
  rpc,
  source,
  keyring,
  signer,
  change,
  limits,
}: SubmitKeyringChangeParams) => {
  const localKeys = keyring.keys.map(({ name, publicKey }) => ({
    name,
    publicKey,
  }));
  const localAuthenticatorHash = bytesToHex(
    keyringAuthenticatorHash(localKeys)
  );
  const rpcUrl = rpc.getRpcUrl();
  const onChain = await getRpcKeyringState(rpcUrl, source);
  if (!onChain.keys || !onChain.authenticatorHash) {
    throw new CustomError(
      "The account has no on-chain Vienna keyring. Upgrade it to a stateful account first."
    );
  }
  if (onChain.authenticatorHash !== localAuthenticatorHash) {
    throw new CustomError(
      "The local keyring does not match the on-chain keyring. Refresh the account from the network before changing keys."
    );
  }
  const context = await getViennaChainContext(rpc, source);
  const operationLimits = resolveLimits(limits);
  let entrypoint: string;
  let parameter: Parameters<typeof encodeKeyringSelfCallUnsignedBytes>[0]["parameter"];

  switch (change.kind) {
    case "add_key": {
      const built = await buildAddKeyParameter({
        chainId: context.chainId,
        source,
        key: change.key,
      });
      entrypoint = "add_key";
      parameter = built.parameterMicheline;
      break;
    }
    case "remove_key":
      entrypoint = "remove_key";
      parameter = keyringRemoveKeyParameterMicheline(change.keyName);
      break;
    case "set_keys": {
      const built = await buildSetKeysParameter({
        chainId: context.chainId,
        source,
        keys: change.keys,
      });
      entrypoint = "set_keys";
      parameter = built.parameterMicheline;
      break;
    }
  }

  const unsignedBytes = encodeKeyringSelfCallUnsignedBytes({
    branch: context.branch,
    source,
    fee: operationLimits.fee,
    counter: context.counter,
    gas_limit: operationLimits.gas_limit,
    storage_limit: operationLimits.storage_limit,
    entrypoint,
    parameter,
  });
  const authenticatorHash = keyringAuthenticatorHash(localKeys);
  const signed = await signForAuthOperation({
    unsignedBytes,
    chainId: context.chainId,
    authenticatorHash,
    keyName: signer.keyName,
    scheme: signer.scheme,
    secretKey: signer.secretKey,
  });
  const opHash = await rpc.injectOperation(
    bytesToHex(signed.signedOperationBytes)
  );
  return { opHash, parameterMicheline: parameter, signed };
};
