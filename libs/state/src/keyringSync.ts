import {
  type Account,
  type ImplicitAccount,
  type MultisigAccount,
  isPendingTzaAccount,
} from "@amami/core";
import { type Keyring, assertValidKeyring } from "@amami/pq-crypto";
import {
  type Network,
  bytesToHex,
  getRpcChainId,
  getRpcKeyringState,
  keyringAuthenticatorHash,
  publicKeyScheme,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { accountsActions } from "./slices";
import { type AppDispatch, type RootState } from "./store";

export type KeyringSyncResult =
  | {
      status: "synced";
      account: ImplicitAccount;
      keyring: Keyring;
    }
  | {
      /** Pending `tza` account: not initialized on-chain yet, nothing to sync. */
      status: "pending";
      account: ImplicitAccount;
    }
  | {
      status: "legacy" | "unavailable";
      account: ImplicitAccount;
    };

export const stripEmbeddedKeyring = (account: ImplicitAccount): ImplicitAccount => {
  const { keyring: _keyring, keyringSalt: _salt, ...stripped } =
    account as ImplicitAccount & { keyringSalt?: string };
  return stripped as ImplicitAccount;
};

const withKeyring = (
  account: ImplicitAccount,
  keyring: Keyring
): ImplicitAccount => ({
  ...stripEmbeddedKeyring(account),
  keyring,
});

const inFlight = new Map<string, Promise<KeyringSyncResult>>();

/** Old staged secrets not matching chain state are discarded after this TTL. */
export const PENDING_KEYRING_SECRET_TTL_MS = 60 * 60 * 1000;

/** Test helper: forget in-flight sync requests. */
export const resetKeyringSyncCache = () => inFlight.clear();

type SyncContext = {
  dispatch: AppDispatch;
  getState: () => RootState;
};

const syncAccountKeyringUncached = async (
  { dispatch, getState }: SyncContext,
  account: ImplicitAccount,
  network: Network
): Promise<KeyringSyncResult> => {
  const pkh = account.address.pkh;
  const networkName = network.name;
  const isPending =
    isPendingTzaAccount(account) ||
    getState().accounts.items.some(
      item => item.address.pkh === pkh && isPendingTzaAccount(item)
    );
  const knownKeyring =
    getState().accounts.keyrings[networkName]?.[pkh]?.keyring ??
    account.keyring;

  let rpcState: Awaited<ReturnType<typeof getRpcKeyringState>>;
  let chainId: string;
  try {
    [rpcState, chainId] = await Promise.all([
      getRpcKeyringState(network.rpcUrl, pkh),
      getRpcChainId(network.rpcUrl),
    ]);
  } catch (error) {
    if (knownKeyring) {
      const message = error instanceof Error ? error.message : String(error);
      throw new CustomError(
        `Unable to verify the on-chain keyring: ${message}`
      );
    }
    // A legacy account with no known keyring can continue if the RPC is
    // unavailable; stateful/known accounts are blocked above.
    return {
      status: "unavailable",
      account: stripEmbeddedKeyring(account),
    };
  }

  if (rpcState.keys === null && rpcState.authenticatorHash === null) {
    if (isPending) {
      // A counterfactual tza address has no on-chain keyring until it is
      // initialized: this must never prune its local key material.
      return {
        status: "pending",
        account: stripEmbeddedKeyring(account),
      };
    }
    if (getState().accounts.keyrings[networkName]?.[pkh]) {
      dispatch(accountsActions.removeAccountKeyring({ networkName, pkh }));
    }
    const pending = getState().accounts.pendingKeyringSecrets[networkName]?.[pkh];
    if (pending) {
      for (const keyName of Object.keys(pending)) {
        dispatch(
          accountsActions.discardPendingKeyringSecret({
            networkName,
            pkh,
            keyName,
          })
        );
      }
    }
    const staleSecrets =
      getState().accounts.keyringSecretKeys[networkName]?.[pkh];
    if (staleSecrets) {
      for (const keyName of Object.keys(staleSecrets)) {
        dispatch(
          accountsActions.removeKeyringSecretKey({ networkName, pkh, keyName })
        );
      }
    }
    return {
      status: "legacy",
      account: stripEmbeddedKeyring(account),
    };
  }

  if (!rpcState.keys || !rpcState.authenticatorHash) {
    throw new CustomError("Incomplete keyring state returned by RPC.");
  }

  const keys = rpcState.keys.map(({ name, publicKey }) => ({
    name,
    publicKey,
    scheme: publicKeyScheme(publicKey),
  }));
  const keyring: Keyring = { keys };
  assertValidKeyring(keyring);

  const rescueEntry = keys.find(key => key.name === "rescue_key");
  if (
    !rescueEntry ||
    (rpcState.rescueKey !== null &&
      rescueEntry.publicKey !== rpcState.rescueKey)
  ) {
    throw new CustomError("RPC rescue key does not match the keyring.");
  }

  const defaultKey = keys.find(key => key.name === "default");
  if (
    rpcState.managerKey !== null &&
    defaultKey?.publicKey !== rpcState.managerKey
  ) {
    throw new CustomError("RPC manager key does not match the default keyring key.");
  }

  const computedHash = bytesToHex(
    keyringAuthenticatorHash(
      keys.map(({ name, publicKey }) => ({ name, publicKey }))
    )
  );
  if (computedHash !== rpcState.authenticatorHash) {
    throw new CustomError(
      "Keyring returned by RPC does not match its authenticator hash."
    );
  }

  const pendingForAccount = getState().accounts.pendingKeyringSecrets[
    networkName
  ]?.[pkh];
  if (pendingForAccount) {
    for (const [keyName, pending] of Object.entries(pendingForAccount)) {
      if (!pending) {
        continue;
      }
      if (
        keys.some(
          key => key.name === keyName && key.publicKey === pending.publicKey
        )
      ) {
        dispatch(
          accountsActions.promotePendingKeyringSecret({
            networkName,
            pkh,
            keyName,
          })
        );
      } else if (
        pending.stagedAt !== undefined &&
        Date.now() - pending.stagedAt > PENDING_KEYRING_SECRET_TTL_MS
      ) {
        dispatch(
          accountsActions.discardPendingKeyringSecret({
            networkName,
            pkh,
            keyName,
          })
        );
      }
    }
  }

  const storedSecrets = getState().accounts.keyringSecretKeys[networkName]?.[pkh];
  if (storedSecrets) {
    for (const keyName of Object.keys(storedSecrets)) {
      if (!keys.some(key => key.name === keyName)) {
        dispatch(
          accountsActions.removeKeyringSecretKey({ networkName, pkh, keyName })
        );
      }
    }
  }

  const syncedAt = Date.now();
  if (getState().accounts.items.some(item => item.address.pkh === pkh)) {
    dispatch(
      accountsActions.setAccountKeyring({
        networkName,
        pkh,
        keyring,
        authenticatorHash: rpcState.authenticatorHash,
        syncedAt,
        chainId,
      })
    );
  }
  return {
    status: "synced",
    keyring,
    account: withKeyring(account, keyring),
  };
};

export const syncAccountKeyring = (
  context: SyncContext,
  account: ImplicitAccount,
  network: Network
): Promise<KeyringSyncResult> => {
  const key = `${network.name}|${network.rpcUrl}|${account.address.pkh}`;
  const existing = inFlight.get(key);
  if (existing) {
    return existing;
  }
  const promise = syncAccountKeyringUncached(context, account, network).finally(
    () => {
      inFlight.delete(key);
    }
  );
  inFlight.set(key, promise);
  return promise;
};

export const replaceSyncedAccounts = <T extends Account>(
  account: T,
  synced: ImplicitAccount
): T | ImplicitAccount =>
  account.type !== "multisig" && account.address.pkh === synced.address.pkh
    ? synced
    : account;

export type SyncableOperations =
  | {
      type: "implicit";
      sender: ImplicitAccount;
      signer: ImplicitAccount;
    }
  | {
      type: "proposal";
      sender: MultisigAccount;
      signer: ImplicitAccount;
    }
  | {
      type: "native_multisig";
    };

export const syncOperationsWithKeyring = async <T extends SyncableOperations>(
  context: SyncContext,
  operations: T,
  network: Network
): Promise<T> => {
  if (operations.type === "native_multisig") {
    return operations;
  }
  if (!operations.signer.keyring) {
    return operations;
  }
  const synced = await syncAccountKeyring(
    context,
    operations.signer,
    network
  );
  if (operations.type === "proposal") {
    return { ...operations, signer: synced.account };
  }
  return {
    ...operations,
    sender: replaceSyncedAccounts(operations.sender, synced.account),
    signer: synced.account,
  };
};
