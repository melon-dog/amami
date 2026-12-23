import { type ImplicitAccount, type MnemonicAccount } from "@amami/core";
import { decrypt, encrypt } from "@amami/crypto";
import { type Keyring } from "@amami/pq-crypto";
import { CustomError } from "@amami/utils";
import { useMemo } from "react";

import { useGetSecretKey } from "./getAccountData";
import { useSelectedNetwork } from "./network";
import { useAppDispatch } from "./useAppDispatch";
import { useAppSelector } from "./useAppSelector";
import { accountsActions } from "../slices";
import { type PreparedTzaAccount } from "../slices/accounts/State";
import { savePreparedTzaAccount } from "../thunks/viennaAccount";

/** A keyring entry exists on-chain but its secret is not stored on this device. */
export class MissingKeyringSecretError extends CustomError {
  constructor(keyName: string) {
    super(`Missing secret key for keyring key "${keyName}".`);
    this.name = "MissingKeyringSecretError";
  }
}

/** Decrypts the secret key for the selected keyring entry on the current network. */
export const useGetKeyringSecretKey = () => {
  const network = useSelectedNetwork();
  const accounts = useAppSelector(state => state.accounts.items);
  const keyrings = useAppSelector(state => state.accounts.keyrings[network.name]);
  const encryptedKeyringSecrets = useAppSelector(
    state => state.accounts.keyringSecretKeys[network.name]
  );
  const encryptedSecretKeys = useAppSelector(
    state => state.accounts.secretKeys
  );
  const getAccountSecretKey = useGetSecretKey();

  return async (
    account: ImplicitAccount,
    keyName: string,
    password: string
  ): Promise<string> => {
    const rawAccount =
      accounts.find(item => item.address.pkh === account.address.pkh) ?? account;
    const scopedKeyring = keyrings?.[account.address.pkh]?.keyring;
    const entry = scopedKeyring?.keys.find(key => key.name === keyName);
    if (!entry) {
      throw new CustomError(`Unknown keyring key: ${keyName}`);
    }
    const encrypted = encryptedKeyringSecrets?.[account.address.pkh]?.[keyName];
    if (encrypted) {
      return decrypt(encrypted, password);
    }
    // The address key secret only stands in for a keyring entry that *is* the
    // address key: after a default rotation the entry named "default" holds
    // another key, and using the address secret would sign with the wrong key.
    const isAddressKey = entry.publicKey === rawAccount.pk;
    if (keyName === "default" && isAddressKey && rawAccount.type === "secret_key") {
      const encryptedSecretKey = encryptedSecretKeys[account.address.pkh];
      if (!encryptedSecretKey) {
        throw new MissingKeyringSecretError(keyName);
      }
      return decrypt(encryptedSecretKey, password);
    }
    // Mnemonic derivation only knows classic schemes: a post-quantum address
    // key must never be replaced by a key derived from the seed path.
    const isClassicEntry =
      entry.scheme !== "ml-dsa-44" && entry.scheme !== "slh-dsa-sha2-128s";
    if (
      keyName === "default" &&
      isAddressKey &&
      isClassicEntry &&
      rawAccount.type === "mnemonic"
    ) {
      return getAccountSecretKey(rawAccount as MnemonicAccount, password);
    }
    throw new MissingKeyringSecretError(keyName);
  };
};

export const useSavePreparedTzaAccount = () => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();
  return (prepared: PreparedTzaAccount) =>
    dispatch(savePreparedTzaAccount(prepared, network.name));
};

export type SaveKeyringMutation = {
  pkh: string;
  keyring: Keyring;
  password: string;
  addedSecrets?: Record<string, string>;
  removedKeyName?: string;
};

export const useSaveAccountKeyring = () => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();

  return async ({
    pkh,
    keyring,
    password,
    addedSecrets,
    removedKeyName,
  }: SaveKeyringMutation) => {
    const networkName = network.name;
    for (const [keyName, secret] of Object.entries(addedSecrets ?? {})) {
      const encryptedSecretKey = await encrypt(secret, password);
      dispatch(
        accountsActions.addKeyringSecretKey({
          networkName,
          pkh,
          keyName,
          encryptedSecretKey,
        })
      );
    }
    dispatch(accountsActions.setAccountKeyring({ networkName, pkh, keyring }));
    if (
      removedKeyName &&
      !keyring.keys.some(key => key.name === removedKeyName)
    ) {
      dispatch(
        accountsActions.removeKeyringSecretKey({
          networkName,
          pkh,
          keyName: removedKeyName,
        })
      );
    }
  };
};

/** Key names of the keyring secrets staged for an account on the selected network. */
export const usePendingKeyringSecretNames = (pkh: string): string[] => {
  const network = useSelectedNetwork();
  const pending = useAppSelector(
    state => state.accounts.pendingKeyringSecrets[network.name]?.[pkh]
  );

  return useMemo(
    () =>
      Object.entries(pending ?? {}).flatMap(([keyName, secret]) =>
        secret ? [keyName] : []
      ),
    [pending]
  );
};

export const usePendingKeyringSecret = (flush?: () => Promise<void>) => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();
  const networkName = network.name;

  const stage = async ({
    pkh,
    keyName,
    publicKey,
    secretKey,
    password,
  }: {
    pkh: string;
    keyName: string;
    publicKey: string;
    secretKey: string;
    password: string;
  }) => {
    const encryptedSecretKey = await encrypt(secretKey, password);
    dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName,
        pkh,
        keyName,
        encryptedSecretKey,
        publicKey,
        stagedAt: Date.now(),
      })
    );
  };
  const discard = (pkh: string, keyName: string) =>
    dispatch(
      accountsActions.discardPendingKeyringSecret({
        networkName,
        pkh,
        keyName,
      })
    );
  const promote = (pkh: string, keyName: string) =>
    dispatch(
      accountsActions.promotePendingKeyringSecret({
        networkName,
        pkh,
        keyName,
      })
    );

  /**
   * Stages the new secret before injecting the mutation, discards it when
   * injection itself fails, and promotes it only after inclusion. If waiting
   * for inclusion fails ambiguously the secret stays pending so the next RPC
   * sync can reconcile it against chain state.
   */
  type PendingSecret = {
    pkh: string;
    keyName: string;
    publicKey: string;
    secretKey: string;
    password: string;
  };

  const runMany = async <T,>(
    secrets: PendingSecret[],
    inject: () => Promise<T>,
    waitForInclusion: (submitted: T) => Promise<void>
  ): Promise<T> => {
    try {
      await Promise.all(secrets.map(stage));
      // Persist the staged secrets before injecting: if the app stops after
      // injection, they must survive to reconcile with chain state.
      await flush?.();
    } catch (error) {
      for (const secret of secrets) {
        discard(secret.pkh, secret.keyName);
      }
      throw error;
    }
    let submitted: T;
    try {
      submitted = await inject();
    } catch (error) {
      for (const secret of secrets) {
        discard(secret.pkh, secret.keyName);
      }
      throw error;
    }
    await waitForInclusion(submitted);
    for (const secret of secrets) {
      promote(secret.pkh, secret.keyName);
    }
    return submitted;
  };

  const run = <T,>(
    secret: PendingSecret,
    inject: () => Promise<T>,
    waitForInclusion: (submitted: T) => Promise<void>
  ): Promise<T> => runMany([secret], inject, waitForInclusion);

  return { stage, discard, promote, run, runMany };
};
