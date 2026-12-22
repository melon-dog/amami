import { type ImplicitAccount, isPendingTzaAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { useMemo } from "react";

import { useSelectedNetwork } from "./network";
import { useAppDispatch } from "./useAppDispatch";
import { useAppSelector } from "./useAppSelector";
import { accountsActions } from "../slices";
import { type PendingTzaAccount } from "../slices/accounts/State";
import { saveMnemonicTzaAccount } from "../thunks/viennaAccount";

const definedEntries = (
  record: Record<string, EncryptedData | undefined> | undefined
): Record<string, EncryptedData> =>
  Object.fromEntries(
    Object.entries(record ?? {}).filter(
      (entry): entry is [string, EncryptedData] => entry[1] !== undefined
    )
  );

/** Pending `tza` accounts of the selected network, with their key material. */
export const usePendingTzaAccounts = (): PendingTzaAccount[] => {
  const network = useSelectedNetwork();
  const items = useAppSelector(state => state.accounts.items);
  const keyrings = useAppSelector(
    state => state.accounts.keyrings[network.name]
  );
  const secretKeys = useAppSelector(state => state.accounts.secretKeys);
  const keyringSecretKeys = useAppSelector(
    state => state.accounts.keyringSecretKeys[network.name]
  );

  return useMemo(
    () =>
      items.flatMap(item => {
        if (
          !isPendingTzaAccount(item) ||
          item.pendingInit.networkName !== network.name
        ) {
          return [];
        }
        const keyring = keyrings?.[item.address.pkh]?.keyring;
        const encryptedSecretKey =
          secretKeys[item.address.pkh] ??
          keyringSecretKeys?.[item.address.pkh]?.default;
        const account = keyring ? { ...item, keyring } : item;
        const prepared =
          keyring && encryptedSecretKey
            ? {
                account: { ...account, keyringSalt: item.pendingInit.salt },
                encryptedSecretKey,
                encryptedKeyringSecretKeys: definedEntries(
                  keyringSecretKeys?.[item.address.pkh]
                ),
              }
            : undefined;

        return [{ account, prepared }];
      }),
    [items, keyrings, secretKeys, keyringSecretKeys, network.name]
  );
};

export const usePendingTzaAccount = (pkh: string | undefined) => {
  const pendingAccounts = usePendingTzaAccounts();

  return useMemo(
    () => pendingAccounts.find(entry => entry.account.address.pkh === pkh),
    [pendingAccounts, pkh]
  );
};

type SaveMnemonicTzaAccountParams = Omit<
  Parameters<typeof saveMnemonicTzaAccount>[0],
  "networkName"
>;

export const useSaveMnemonicTzaAccount = () => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();

  return (params: SaveMnemonicTzaAccountParams) =>
    dispatch(saveMnemonicTzaAccount({ ...params, networkName: network.name }));
};

export const useRemovePendingTzaAccount = () => {
  const dispatch = useAppDispatch();

  return (account: ImplicitAccount) =>
    dispatch(accountsActions.removeAccount(account));
};
