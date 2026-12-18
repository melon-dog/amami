import { type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import { type RawPkh } from "@amami/tezos";
import { CustomError, fromPairs } from "@amami/utils";
import { createAsyncThunk } from "@reduxjs/toolkit";

import { type AccountsState } from "../slices/accounts/State";

const reencrypt = async (
  encrypted: EncryptedData,
  currentPassword: string,
  newPassword: string
): Promise<EncryptedData> => {
  const value = await decrypt(encrypted, currentPassword);
  return encrypt(value, newPassword);
};

export const changeMnemonicPassword = createAsyncThunk<
  {
    newEncryptedMnemonics: Record<string, EncryptedData | undefined>;
    newEncryptedSecretKeys: Record<RawPkh, EncryptedData | undefined>;
    newEncryptedKeyringSecretKeys: AccountsState["keyringSecretKeys"];
    newEncryptedPendingKeyringSecrets: AccountsState["pendingKeyringSecrets"];
    newEncryptedTzaDrafts: AccountsState["tzaDrafts"];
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

  const {
    seedPhrases,
    secretKeys,
    keyringSecretKeys,
    pendingKeyringSecrets,
    tzaDrafts,
  } = getState().accounts;

  if (
    Object.keys(seedPhrases).length === 0 &&
    Object.keys(secretKeys).length === 0 &&
    Object.keys(keyringSecretKeys).length === 0 &&
    Object.keys(pendingKeyringSecrets).length === 0 &&
    Object.keys(tzaDrafts).length === 0
  ) {
    throw new CustomError("No local keys to update.");
  }

  const initialSeedPhrases = { ...seedPhrases };
  const initialSecretKeys = { ...secretKeys };
  const initialKeyringSecretKeys = { ...keyringSecretKeys };
  const initialPendingKeyringSecrets = { ...pendingKeyringSecrets };
  const initialTzaDrafts = { ...tzaDrafts };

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

  const newEncryptedKeyringSecretKeys = fromPairs(
    await Promise.all(
      Object.entries(keyringSecretKeys).map(async ([networkName, accountsMap]) => {
        if (!accountsMap) {
          return [networkName, undefined];
        }
        const reencryptedAccounts = fromPairs(
          await Promise.all(
            Object.entries(accountsMap).map(async ([pkh, secretsValue]) => {
              if (!secretsValue) {
                return [pkh, undefined];
              }
              const reencryptedSecrets = fromPairs(
                await Promise.all(
                  Object.entries(secretsValue).map(async ([keyName, currentEncryptedSecret]) => {
                    if (!currentEncryptedSecret) {
                      return [keyName, undefined];
                    }
                    try {
                      return [
                        keyName,
                        await reencrypt(currentEncryptedSecret, currentPassword, newPassword),
                      ];
                    } catch (err: any) {
                      throw new CustomError(err.message);
                    }
                  })
                )
              );
              return [pkh, reencryptedSecrets];
            })
          )
        );
        return [networkName, reencryptedAccounts];
      })
    )
  ) as AccountsState["keyringSecretKeys"];

  const newEncryptedPendingKeyringSecrets = fromPairs(
    await Promise.all(
      Object.entries(pendingKeyringSecrets).map(async ([networkName, pendingByAccount]) => {
        if (!pendingByAccount) {
          return [networkName, undefined];
        }
        const reencryptedAccounts = fromPairs(
          await Promise.all(
            Object.entries(pendingByAccount).map(async ([pkh, pendingKeys]) => {
              if (!pendingKeys) {
                return [pkh, undefined];
              }
              const reencryptedKeys = fromPairs(
                await Promise.all(
                  Object.entries(pendingKeys).map(async ([keyName, pending]) => {
                    if (!pending) {
                      return [keyName, undefined];
                    }
                    try {
                      return [
                        keyName,
                        {
                          ...pending,
                          encryptedSecretKey: await reencrypt(
                            pending.encryptedSecretKey,
                            currentPassword,
                            newPassword
                          ),
                        },
                      ];
                    } catch (err: any) {
                      throw new CustomError(err.message);
                    }
                  })
                )
              );
              return [pkh, reencryptedKeys];
            })
          )
        );
        return [networkName, reencryptedAccounts];
      })
    )
  ) as AccountsState["pendingKeyringSecrets"];

  const newEncryptedTzaDrafts = fromPairs(
    await Promise.all(
      Object.entries(tzaDrafts).map(async ([networkName, draft]) => {
        if (!draft) {
          return [networkName, undefined];
        }
        try {
          const encryptedSecretKey = await reencrypt(
            draft.encryptedSecretKey,
            currentPassword,
            newPassword
          );
          const encryptedKeyringSecretKeys = fromPairs(
            await Promise.all(
              Object.entries(draft.encryptedKeyringSecretKeys).map(
                async ([keyName, encryptedSecret]) => [
                  keyName,
                  await reencrypt(encryptedSecret, currentPassword, newPassword),
                ]
              )
            )
          ) as Record<string, EncryptedData>;
          return [
            networkName,
            { ...draft, encryptedSecretKey, encryptedKeyringSecretKeys },
          ];
        } catch (err: any) {
          throw new CustomError(err.message);
        }
      })
    )
  ) as AccountsState["tzaDrafts"];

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
    !areMapsUnchanged(initialSecretKeys, currentAccounts.secretKeys) ||
    !areMapsUnchanged(initialKeyringSecretKeys, currentAccounts.keyringSecretKeys) ||
    !areMapsUnchanged(
      initialPendingKeyringSecrets,
      currentAccounts.pendingKeyringSecrets
    ) ||
    !areMapsUnchanged(initialTzaDrafts, currentAccounts.tzaDrafts)
  ) {
    throw new CustomError(
      "Accounts changed while the password was being updated. Please try again."
    );
  }

  return {
    newEncryptedMnemonics: fromPairs(newEncryptedMnemonics),
    newEncryptedSecretKeys: fromPairs(newEncryptedSecretKeys),
    newEncryptedKeyringSecretKeys,
    newEncryptedPendingKeyringSecrets,
    newEncryptedTzaDrafts,
  };
});
