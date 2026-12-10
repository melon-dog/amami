import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import { type RawPkh } from "@amami/tezos";
import { CustomError, fromPairs } from "@amami/utils";
import { createAsyncThunk } from "@reduxjs/toolkit";

import { type AccountsState } from "../slices/accounts/State";

export const changeMnemonicPassword = createAsyncThunk<
  {
    newEncryptedMnemonics: Record<string, EncryptedData | undefined>;
    newEncryptedSecretKeys: Record<RawPkh, EncryptedData | undefined>;
  },
  {
    currentPassword: string;
    newPassword: string;
  },
  { state: { accounts: AccountsState } }
>("accounts/changeMnemonicPassword", async ({ currentPassword, newPassword }, { getState }) => {
  if (currentPassword === newPassword) {
    throw new CustomError(
      "New password must be different from the current password"
    );
  }

  const { seedPhrases, secretKeys } = getState().accounts;

  if (Object.keys(seedPhrases).length === 0 && Object.keys(secretKeys).length === 0) {
    throw new CustomError("No local keys to update.");
  }

  const initialSeedPhrases = { ...seedPhrases };
  const initialSecretKeys = { ...secretKeys };

  const newEncryptedMnemonics = await Promise.all(
    Object.entries(seedPhrases).map(async ([fingerprint, currentEncryptedMnemonic]) => {
      if (!currentEncryptedMnemonic) {
        throw new CustomError("No encrypted mnemonic found");
      }
      try {
        // Re-encrypt mnemonic with new password
        const mnemonic = await decrypt(currentEncryptedMnemonic, currentPassword);
        const newEncryptedMnemonic = await encrypt(mnemonic, newPassword);

        return [fingerprint, newEncryptedMnemonic];
      } catch (err: any) {
        throw new CustomError(err.message);
      }
    })
  );

  const newEncryptedSecretKeys = await Promise.all(
    Object.entries(secretKeys).map(async ([pkh, currentEncryptedSecretKey]) => {
      if (!currentEncryptedSecretKey) {
        return [pkh, undefined];
      }
      try {
        const secretKey = await decrypt(currentEncryptedSecretKey, currentPassword);
        const newEncryptedSecretKey = await encrypt(secretKey, newPassword);

        return [pkh, newEncryptedSecretKey];
      } catch (err: any) {
        throw new CustomError(err.message);
      }
    })
  );

  const currentAccounts = getState().accounts;
  const areMapsUnchanged = (
    before: Record<string, unknown>,
    after: Record<string, unknown>
  ) => {
    const beforeKeys = Object.keys(before);
    const afterKeys = Object.keys(after);

    return (
      beforeKeys.length === afterKeys.length &&
      beforeKeys.every(key => before[key] === after[key])
    );
  };

  if (
    !areMapsUnchanged(initialSeedPhrases, currentAccounts.seedPhrases) ||
    !areMapsUnchanged(initialSecretKeys, currentAccounts.secretKeys)
  ) {
    throw new CustomError(
      "Accounts changed while the password was being updated. Please try again."
    );
  }

  return {
    newEncryptedMnemonics: fromPairs(newEncryptedMnemonics),
    newEncryptedSecretKeys: fromPairs(newEncryptedSecretKeys),
  };
});
