import {
  type AccountType,
  type ImplicitAccount,
  type LedgerAccount,
  type MnemonicAccount,
  type SecretKeyAccount,
} from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { type Keyring } from "@amami/pq-crypto";
import { type NetworkName, type RawPkh } from "@amami/tezos";
import { CustomError, remove } from "@amami/utils";
import { createSlice } from "@reduxjs/toolkit";

import {
  type AccountsState,
  type PendingKeyringSecret,
  type PreparedTzaAccount,
  type ScopedKeyring,
} from "./State";
import { changeMnemonicPassword } from "../../thunks/changeMnemonicPassword";

export const accountsInitialState: AccountsState = {
  items: [],
  hiddenAccounts: [],
  seedPhrases: {},
  secretKeys: {},
  keyrings: {},
  keyringSecretKeys: {},
  pendingKeyringSecrets: {},
  tzaDrafts: {},
  password: "",
};

/**
 * Stores accounts info.
 *
 * Actions related to adding or renaming accounts do not check for uniqueness of the account name.
 * In prod code use them with {@link utils/mnemonic#useGetNextAvailableAccountLabels} hook to generate unique account names.
 */
export const accountsSlice = createSlice({
  name: "accounts",
  initialState: accountsInitialState,
  extraReducers: builder => {
    builder.addCase(changeMnemonicPassword.fulfilled, (state, action) => {
      const {
        newEncryptedMnemonics,
        newEncryptedSecretKeys,
        newEncryptedKeyringSecretKeys,
        newEncryptedPendingKeyringSecrets,
        newEncryptedTzaDrafts,
      } = action.payload;
      // Only update the encrypted data in the store if the password change was successful. The accounts remain unchanged.
      state.seedPhrases = newEncryptedMnemonics;
      state.secretKeys = newEncryptedSecretKeys;
      state.keyringSecretKeys = newEncryptedKeyringSecretKeys;
      state.pendingKeyringSecrets = newEncryptedPendingKeyringSecrets;
      state.tzaDrafts = newEncryptedTzaDrafts;
    });
  },
  reducers: {
    reset: () => accountsInitialState,
    // Do not call this directly, use useRemoveMnemonic from setAccountDataHooks
    removeMnemonicAndAccounts: (
      state,
      { payload }: { type: string; payload: { fingerPrint: string } }
    ) => {
      const { fingerPrint } = payload;
      const removedPkhs = state.items
        .filter(a => a.type === "mnemonic" && a.seedFingerPrint === fingerPrint)
        .map(a => a.address.pkh);
      state.items = state.items.filter(
        a => !(a.type === "mnemonic" && a.seedFingerPrint === fingerPrint)
      );
      state.hiddenAccounts = withoutPkhs(state.hiddenAccounts, removedPkhs);
      if (state.current && removedPkhs.includes(state.current)) {
        state.current = undefined;
      }
      delete state.seedPhrases[fingerPrint];
      removedPkhs.forEach(pkh => removeScopedKeyringData(state, pkh));
    },
    // Do not call this directly, use useRemoveNonMnemonic from setAccountDataHooks
    removeNonMnemonicAccounts: (
      state,
      { payload }: { type: string; payload: { accountType: AccountType } }
    ) => {
      const removedPkhs = state.items
        .filter(account => account.type !== "mnemonic" && account.type === payload.accountType)
        .map(account => account.address.pkh);
      state.items = remove(
        state.items,
        account => account.type === "mnemonic" || account.type !== payload.accountType
      );
      state.hiddenAccounts = withoutPkhs(state.hiddenAccounts, removedPkhs);
      if (payload.accountType === "secret_key") {
        state.secretKeys = {};
      }
      removedPkhs.forEach(pkh => removeScopedKeyringData(state, pkh));
    },
    // Do not call this directly, use useRemoveAccount from setAccountDataHooks
    removeAccount: (
      state,
      { payload }: { type: string; payload: LedgerAccount | SecretKeyAccount }
    ) => {
      remove(state.items, account => account.address.pkh === payload.address.pkh);
      state.hiddenAccounts = withoutPkhs(state.hiddenAccounts, [payload.address.pkh]);
      if (payload.type === "secret_key") {
        delete state.secretKeys[payload.address.pkh];
      }
      removeScopedKeyringData(state, payload.address.pkh);
    },
    // Do not call this directly, use the RenameAccount thunk
    renameAccount: (
      state,
      { payload }: { type: string; payload: { account: ImplicitAccount; newName: string } }
    ) => {
      const { account, newName } = payload;
      if (newName.length === 0) {
        throw new CustomError("Cannot rename account to an empty name.");
      }
      if (state.items.find(a => a.label === newName)) {
        throw new CustomError(
          `Cannot rename account ${account.address.pkh} to ${newName} since the name already exists.`
        );
      }
      const accountToRename = state.items.find(
        a => a.address.pkh === account.address.pkh && a.label === account.label
      );
      if (accountToRename) {
        accountToRename.label = newName;
      }
    },
    /**
     * For mnemonics used as a part of {@link ./hooks/mnemonic#useDeriveMnemonicAccount} hook (for setting unique account name).
     * */
    addAccount: (state, { payload }: { payload: ImplicitAccount }) => {
      state.items = concatUnique(state.items, [payload]);
    },
    /**
     * Creates a mnemonic group.
     * Used as a part of {@link ./hooks/mnemonic#useRestoreRevealedMnemonicAccounts} hook (for setting unique account names inside the group).
     * */
    addMnemonicAccounts: (
      state,
      {
        payload: { encryptedMnemonic, accounts, seedFingerprint },
      }: {
        type: string;
        payload: {
          seedFingerprint: string;
          encryptedMnemonic: EncryptedData;
          accounts: MnemonicAccount[];
        };
      }
    ) => {
      state.items = concatUnique(state.items, accounts);
      state.seedPhrases[seedFingerprint] = encryptedMnemonic;
    },
    addSecretKey: (
      state,
      {
        payload: { pkh, encryptedSecretKey },
      }: { payload: { encryptedSecretKey: EncryptedData; pkh: RawPkh } }
    ) => {
      state.secretKeys[pkh] = encryptedSecretKey;
    },
    addKeyringSecretKey: (
      state,
      {
        payload: { networkName, pkh, keyName, encryptedSecretKey },
      }: {
        payload: {
          networkName: NetworkName;
          pkh: RawPkh;
          keyName: string;
          encryptedSecretKey: EncryptedData;
        };
      }
    ) => {
      const networkSecrets =
        state.keyringSecretKeys[networkName] ??
        (state.keyringSecretKeys[networkName] = {});
      networkSecrets[pkh] = {
        ...networkSecrets[pkh],
        [keyName]: encryptedSecretKey,
      };
    },
    removeKeyringSecretKey: (
      state,
      { payload }: { payload: { networkName: NetworkName; pkh: RawPkh; keyName: string } }
    ) => {
      const keyringSecrets = state.keyringSecretKeys[payload.networkName]?.[
        payload.pkh
      ] as Record<string, EncryptedData | undefined> | undefined;
      if (keyringSecrets) {
        delete keyringSecrets[payload.keyName];
      }
    },
    stagePendingKeyringSecret: (
      state,
      {
        payload: {
          networkName,
          pkh,
          keyName,
          encryptedSecretKey,
          publicKey,
          stagedAt,
        },
      }: {
        payload: {
          networkName: NetworkName;
          pkh: RawPkh;
          keyName: string;
          encryptedSecretKey: EncryptedData;
          publicKey: string;
          stagedAt?: number;
        };
      }
    ) => {
      const networkPending =
        state.pendingKeyringSecrets[networkName] ??
        (state.pendingKeyringSecrets[networkName] = {});
      networkPending[pkh] = {
        ...networkPending[pkh],
        [keyName]: { encryptedSecretKey, publicKey, stagedAt },
      };
    },
    discardPendingKeyringSecret: (
      state,
      { payload }: { payload: { networkName: NetworkName; pkh: RawPkh; keyName: string } }
    ) => {
      const pending = state.pendingKeyringSecrets[payload.networkName]?.[
        payload.pkh
      ] as Record<string, PendingKeyringSecret | undefined> | undefined;
      if (pending) {
        delete pending[payload.keyName];
      }
    },
    promotePendingKeyringSecret: (
      state,
      { payload }: { payload: { networkName: NetworkName; pkh: RawPkh; keyName: string } }
    ) => {
      const pendingNetwork = state.pendingKeyringSecrets[payload.networkName];
      const pending = pendingNetwork?.[payload.pkh] as
        | Record<string, PendingKeyringSecret | undefined>
        | undefined;
      const staged = pending?.[payload.keyName];
      if (!staged) {
        return;
      }
      const networkSecrets =
        state.keyringSecretKeys[payload.networkName] ??
        (state.keyringSecretKeys[payload.networkName] = {});
      networkSecrets[payload.pkh] = {
        ...networkSecrets[payload.pkh],
        [payload.keyName]: staged.encryptedSecretKey,
      };
      delete pending[payload.keyName];
    },
    /** Stores or updates the public keyring metadata of an account on one network. */
    setAccountKeyring: (
      state,
      {
        payload,
      }: {
        payload: {
          networkName: NetworkName;
          pkh: RawPkh;
          keyring: Keyring;
          authenticatorHash?: string;
          syncedAt?: number;
          chainId?: string;
        };
      }
    ) => {
      const account = state.items.find(item => item.address.pkh === payload.pkh);
      if (!account) {
        throw new CustomError(`Cannot set the keyring of unknown account ${payload.pkh}.`);
      }
      const networkKeyrings =
        state.keyrings[payload.networkName] ?? (state.keyrings[payload.networkName] = {});
      const scoped: ScopedKeyring = { keyring: payload.keyring };
      if (payload.authenticatorHash !== undefined) {
        scoped.authenticatorHash = payload.authenticatorHash;
        scoped.syncedAt = payload.syncedAt;
        scoped.chainId = payload.chainId;
      }
      networkKeyrings[payload.pkh] = scoped;
    },
    removeAccountKeyring: (
      state,
      { payload }: { payload: { networkName: NetworkName; pkh: RawPkh } }
    ) => {
      const networkKeyrings = state.keyrings[payload.networkName];
      if (networkKeyrings) {
        delete networkKeyrings[payload.pkh];
      }
    },
    saveTzaDraft: (
      state,
      { payload }: { payload: { networkName: NetworkName; draft: PreparedTzaAccount } }
    ) => {
      state.tzaDrafts[payload.networkName] = payload.draft;
    },
    removeTzaDraft: (state, { payload }: { payload: { networkName: NetworkName } }) => {
      delete state.tzaDrafts[payload.networkName];
    },
    setCurrent: (state, { payload: address }: { payload: RawPkh | undefined }) => {
      state.current = address;
    },
    setAccountHidden: (
      state,
      { payload }: { payload: { pkh: RawPkh; hidden: boolean } }
    ) => {
      const { pkh, hidden } = payload;
      const isHidden = state.hiddenAccounts.includes(pkh);

      if (hidden && !isHidden) {
        state.hiddenAccounts.push(pkh);
      } else if (!hidden && isHidden) {
        state.hiddenAccounts = withoutPkhs(state.hiddenAccounts, [pkh]);
      }

      if (hidden && state.current === pkh) {
        state.current = state.items.find(
          account =>
            account.address.pkh !== pkh && !state.hiddenAccounts.includes(account.address.pkh)
        )?.address.pkh;
      }
    },
    removeHiddenAccounts: (state, { payload }: { payload: RawPkh[] }) => {
      state.hiddenAccounts = withoutPkhs(state.hiddenAccounts, payload);
    },
    setIsVerified: (
      state,
      { payload: { pkh, isVerified } }: { payload: { pkh: RawPkh; isVerified: boolean } }
    ) => {
      const account = state.items.find(account => account.address.pkh === pkh) as MnemonicAccount;

      account.isVerified = isVerified;
    },
    setPassword: (state, { payload }: { payload: string }) => {
      state.password = payload;
    },
  },
});

const removeScopedKeyringData = (state: AccountsState, pkh: RawPkh) => {
  for (const networkKeyrings of Object.values(state.keyrings)) {
    delete networkKeyrings?.[pkh];
  }
  for (const networkSecrets of Object.values(state.keyringSecretKeys)) {
    delete networkSecrets?.[pkh];
  }
  for (const networkPending of Object.values(state.pendingKeyringSecrets)) {
    delete networkPending?.[pkh];
  }
  for (const [networkName, draft] of Object.entries(state.tzaDrafts)) {
    if (draft?.account.address.pkh === pkh) {
      delete state.tzaDrafts[networkName];
    }
  }
};

const withoutPkhs = (pkhs: RawPkh[], pkhsToRemove: RawPkh[]) =>
  pkhs.filter(pkh => !pkhsToRemove.includes(pkh));

const concatUnique = (existingAccounts: ImplicitAccount[], newAccounts: ImplicitAccount[]) => {
  newAccounts.forEach(newAccount => {
    if (
      existingAccounts.some(
        existingAccount => existingAccount.address.pkh === newAccount.address.pkh
      )
    ) {
      throw new CustomError(
        `Can't add account with address ${newAccount.address.pkh} because it already exists.`
      );
    }
  });

  return [...existingAccounts, ...newAccounts];
};

export const accountsActions = accountsSlice.actions;
