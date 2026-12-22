import { type ImplicitAccount, isTzaAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { useMemo } from "react";

import { useSelectedNetwork } from "./network";
import { useAppDispatch } from "./useAppDispatch";
import { useAppSelector } from "./useAppSelector";
import { accountsActions } from "../slices";
import { type PendingTzaAccount } from "../slices/accounts/State";
import {
  saveImportedTzaAccounts,
  saveMnemonicTzaAccount,
} from "../thunks/viennaAccount";

const definedEntries = (
  record: Record<string, EncryptedData | undefined> | undefined
): Record<string, EncryptedData> =>
  Object.fromEntries(
    Object.entries(record ?? {}).filter(
      (entry): entry is [string, EncryptedData] => entry[1] !== undefined
    )
  );

/**
 * Addresses of the seed-derived `tza` accounts that still need `Init_account`
 * on the selected network. A tza counts as initialized once its scoped keyring
 * was verified on-chain (`authenticatorHash` in the persisted cache), so the
 * state is evaluated per network and survives restarts without new requests.
 */
export const usePendingTzaPkhSet = (): Set<string> => {
  const network = useSelectedNetwork();
  const items = useAppSelector(state => state.accounts.items);
  const keyrings = useAppSelector(
    state => state.accounts.keyrings[network.name]
  );

  return useMemo(
    () =>
      new Set(
        items
          .filter(
            item =>
              isTzaAccount(item) &&
              !keyrings?.[item.address.pkh]?.authenticatorHash
          )
          .map(item => item.address.pkh)
      ),
    [items, keyrings]
  );
};

/** Pending `tza` accounts of the selected network, with their key material. */
export const usePendingTzaAccounts = (): PendingTzaAccount[] => {
  const network = useSelectedNetwork();
  const pendingPkhs = usePendingTzaPkhSet();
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
        if (!isTzaAccount(item) || !pendingPkhs.has(item.address.pkh)) {
          return [];
        }
        const keyring = keyrings?.[item.address.pkh]?.keyring;
        const encryptedSecretKey =
          secretKeys[item.address.pkh] ??
          keyringSecretKeys?.[item.address.pkh]?.default;
        const account = keyring ? { ...item, keyring } : item;
        const salt = item.pendingInit?.salt;
        const prepared =
          keyring && encryptedSecretKey && salt
            ? {
                account: { ...account, keyringSalt: salt },
                encryptedSecretKey,
                encryptedKeyringSecretKeys: definedEntries(
                  keyringSecretKeys?.[item.address.pkh]
                ),
              }
            : undefined;

        return [{ account, prepared }];
      }),
    [items, pendingPkhs, keyrings, secretKeys, keyringSecretKeys]
  );
};

export const usePendingTzaAccount = (pkh: string | undefined) => {
  const pendingAccounts = usePendingTzaAccounts();

  return useMemo(
    () => pendingAccounts.find(entry => entry.account.address.pkh === pkh),
    [pendingAccounts, pkh]
  );
};

/** Whether the tza was already initialized (and synced) on any network. */
export const useIsTzaInitializedAnywhere = (pkh: string | undefined): boolean => {
  const keyrings = useAppSelector(state => state.accounts.keyrings);

  return useMemo(
    () =>
      !!pkh &&
      Object.values(keyrings).some(byPkh => !!byPkh?.[pkh]?.authenticatorHash),
    [keyrings, pkh]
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

type SaveImportedTzaAccountsParams = Omit<
  Parameters<typeof saveImportedTzaAccounts>[0],
  "networkName"
>;

export const useSaveImportedTzaAccounts = () => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();

  return (params: SaveImportedTzaAccountsParams) =>
    dispatch(saveImportedTzaAccounts({ ...params, networkName: network.name }));
};

export const useRemovePendingTzaAccount = () => {
  const dispatch = useAppDispatch();

  return (account: ImplicitAccount) =>
    dispatch(accountsActions.removeAccount(account));
};
