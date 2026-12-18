import { type ImplicitAccount, type MnemonicAccount } from "@amami/core";
import { decrypt, encrypt } from "@amami/crypto";
import { type Keyring } from "@amami/pq-crypto";
import { CustomError } from "@amami/utils";

import { useGetSecretKey } from "./getAccountData";
import { useAppDispatch } from "./useAppDispatch";
import { useAppSelector } from "./useAppSelector";
import { accountsActions } from "../slices";
import {
  type PreparedTzaAccount,
  savePreparedTzaAccount,
} from "../thunks/viennaAccount";

/** Decrypts the secret key for the selected keyring entry. */
export const useGetKeyringSecretKey = () => {
  const accounts = useAppSelector(state => state.accounts.items);
  const encryptedKeyringSecrets = useAppSelector(
    state => state.accounts.keyringSecretKeys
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
    const currentAccount =
      accounts.find(item => item.address.pkh === account.address.pkh) ?? account;
    const entry = currentAccount.keyring?.keys.find(key => key.name === keyName);
    if (!entry) {
      throw new CustomError(`Unknown keyring key: ${keyName}`);
    }
    const keyringSecrets = encryptedKeyringSecrets[account.address.pkh] as
      | Record<string, typeof encryptedKeyringSecrets[string][string]>
      | undefined;
    const encrypted = keyringSecrets?.[keyName];
    if (encrypted) {
      return decrypt(encrypted, password);
    }
    if (keyName === "default" && currentAccount.type === "secret_key") {
      const encryptedSecretKey = encryptedSecretKeys[account.address.pkh];
      if (!encryptedSecretKey) {
        throw new CustomError(
          `Missing secret key for keyring key "${keyName}".`
        );
      }
      return decrypt(encryptedSecretKey, password);
    }
    if (keyName === "default" && currentAccount.type === "mnemonic") {
      return getAccountSecretKey(currentAccount as MnemonicAccount, password);
    }
    throw new CustomError(`Missing secret key for keyring key "${keyName}".`);
  };
};

export const useSavePreparedTzaAccount = () => {
  const dispatch = useAppDispatch();
  return (prepared: PreparedTzaAccount) =>
    dispatch(savePreparedTzaAccount(prepared));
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

  return async ({
    pkh,
    keyring,
    password,
    addedSecrets,
    removedKeyName,
  }: SaveKeyringMutation) => {
    for (const [keyName, secret] of Object.entries(addedSecrets ?? {})) {
      const encryptedSecretKey = await encrypt(secret, password);
      dispatch(
        accountsActions.addKeyringSecretKey({
          pkh,
          keyName,
          encryptedSecretKey,
        })
      );
    }
    dispatch(accountsActions.setAccountKeyring({ pkh, keyring }));
    if (removedKeyName) {
      dispatch(
        accountsActions.removeKeyringSecretKey({
          pkh,
          keyName: removedKeyName,
        })
      );
    }
  };
};

export const useAddKeyringSecret = () => {
  const dispatch = useAppDispatch();

  return async ({
    pkh,
    keyName,
    secretKey,
    password,
  }: {
    pkh: string;
    keyName: string;
    secretKey: string;
    password: string;
  }) => {
    const encryptedSecretKey = await encrypt(secretKey, password);
    dispatch(
      accountsActions.addKeyringSecretKey({
        pkh,
        keyName,
        encryptedSecretKey,
      })
    );
  };
};
