import {
  type AccountType,
  type ImplicitAccount,
  type LedgerAccount,
  type MnemonicAccount,
  type SecretKeyAccount,
  type SocialAccount,
} from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { type RawPkh } from "@amami/tezos";
import { CustomError, remove } from "@amami/utils";
import { createSlice } from "@reduxjs/toolkit";

import { type AccountsState } from "./State";
import { changeMnemonicPassword } from "../../thunks/changeMnemonicPassword";

type SocialAccountReplacement = {
  oldSeedFingerPrint: string;
  seedFingerprint: string;
  accounts: MnemonicAccount[];
  encryptedMnemonic: EncryptedData;
};

export const accountsInitialState: AccountsState = {
  items: [],
  hiddenAccounts: [],
  seedPhrases: {},
  secretKeys: {},
  socialPassphrase: undefined,
  password: "",
  alerts: {
    isSocialLoginWarningShown: false,
    isExtensionsWarningShown: false,
  },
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
        newEncryptedSocialPassphrase,
      } = action.payload;
      // Only update the encrypted data in the store if the password change was successful. The accounts remain unchanged.
      state.seedPhrases = newEncryptedMnemonics;
      state.secretKeys = newEncryptedSecretKeys;
      if (newEncryptedSocialPassphrase) {
        state.socialPassphrase = newEncryptedSocialPassphrase;
      }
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
      if (state.defaultAccount && removedPkhs.includes(state.defaultAccount.address.pkh)) {
        state.defaultAccount = undefined;
      }
      if (state.current && removedPkhs.includes(state.current)) {
        state.current = undefined;
      }
      delete state.seedPhrases[fingerPrint];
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
    },
    // Do not call this directly, use useRemoveAccount from setAccountDataHooks
    removeAccount: (
      state,
      { payload }: { type: string; payload: SocialAccount | LedgerAccount | SecretKeyAccount }
    ) => {
      remove(state.items, account => account.address.pkh === payload.address.pkh);
      state.hiddenAccounts = withoutPkhs(state.hiddenAccounts, [payload.address.pkh]);
      if (payload.type === "secret_key") {
        delete state.secretKeys[payload.address.pkh];
      }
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
        if (state.defaultAccount?.address.pkh === accountToRename.address.pkh) {
          state.defaultAccount.label = newName;
        }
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
    /**
     * Replaces all social mnemonic groups in one transaction.
     *
     * All heavy work (derivation, network lookup and encryption) must be done
     * before dispatching this action, so a failure cannot leave the wallet
     * without its old social accounts.
     */
    replaceSocialAccounts: (
      state,
      {
        payload: { groups, encryptedSocialPassphrase },
      }: {
        payload: {
          groups: SocialAccountReplacement[];
          encryptedSocialPassphrase: EncryptedData;
        };
      }
    ) => {
      const oldFingerprints = new Set(groups.map(group => group.oldSeedFingerPrint));
      const removedPkhs = state.items
        .filter(
          account =>
            account.type === "mnemonic" && oldFingerprints.has(account.seedFingerPrint)
        )
        .map(account => account.address.pkh);
      const remainingItems = state.items.filter(
        account =>
          !(account.type === "mnemonic" && oldFingerprints.has(account.seedFingerPrint))
      );
      const newAccounts = groups.flatMap(group => group.accounts);
      const newPkhs = new Set<RawPkh>();

      newAccounts.forEach(account => {
        if (newPkhs.has(account.address.pkh)) {
          throw new CustomError(
            `Can't add account with address ${account.address.pkh} because it already exists.`
          );
        }
        newPkhs.add(account.address.pkh);
      });

      state.items = concatUnique(remainingItems, newAccounts);
      groups.forEach(group => {
        delete state.seedPhrases[group.oldSeedFingerPrint];
        state.seedPhrases[group.seedFingerprint] = group.encryptedMnemonic;
      });
      state.hiddenAccounts = withoutPkhs(state.hiddenAccounts, removedPkhs);
      if (state.defaultAccount && removedPkhs.includes(state.defaultAccount.address.pkh)) {
        state.defaultAccount = undefined;
      }
      if (state.current && removedPkhs.includes(state.current)) {
        state.current = undefined;
      }
      state.socialPassphrase = encryptedSocialPassphrase;
    },
    addSecretKey: (
      state,
      {
        payload: { pkh, encryptedSecretKey },
      }: { payload: { encryptedSecretKey: EncryptedData; pkh: RawPkh } }
    ) => {
      state.secretKeys[pkh] = encryptedSecretKey;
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
    setDefaultAccount: state => {
      if (!state.defaultAccount) {
        state.defaultAccount = hideConfidentialData(state.items[0]);
      }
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
    setSocialPassphrase: (
      state,
      { payload }: { payload: { encrypted: EncryptedData | undefined } }
    ) => {
      state.socialPassphrase = payload.encrypted;
    },
    setAlerts: (
      state,
      { payload }: { payload: { key: keyof AccountsState["alerts"]; value: boolean } }
    ) => {
      state.alerts = {
        ...state.alerts,
        [payload.key]: payload.value,
      };
    },
  },
});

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

function hideConfidentialData(acct: ImplicitAccount): ImplicitAccount {
  const account = { ...acct } as ImplicitAccount;
  if (account.type === "social") {
    if (account.label.includes("@")) {
      account.label =
        account.label.slice(0, 2) + "..." + account.label.slice(account.label.indexOf("@"));
    }
  }
  account.pk = "********";

  return account;
}

export const accountsActions = accountsSlice.actions;
