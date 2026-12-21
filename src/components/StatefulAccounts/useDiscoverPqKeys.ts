import { type MnemonicAccount } from "@amami/core";
import {
  type RootState,
  accountsActions,
  useAppDispatch,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useSyncAccountKeyring,
} from "@amami/state";
import { encrypt } from "@amami/crypto";
import { useStore } from "react-redux";

import { usePqKeyDerivation } from "./usePqKeyDerivation";

/**
 * Best-effort recovery of the keyring secrets which derive from a restored
 * mnemonic. It never throws: a failed RPC leaves the manual recovery available.
 */
export const useDiscoverPqKeys = () => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();
  const store = useStore<RootState>();
  const syncAccountKeyring = useSyncAccountKeyring();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const pqKeyDerivation = usePqKeyDerivation();

  return async ({
    accounts,
    password,
  }: {
    accounts: MnemonicAccount[];
    password: string;
  }): Promise<{ recovered: number }> => {
    const mnemonics = new Map<string, string>();
    let recovered = 0;

    for (const account of accounts) {
      try {
        const synced = await syncAccountKeyring(account, network);
        if (synced.status !== "synced") {
          continue;
        }
        const pkh = account.address.pkh;
        const stored =
          store.getState().accounts.keyringSecretKeys[network.name]?.[pkh] ??
          {};
        const publicKeys = synced.keyring.keys
          .filter(key => !stored[key.name])
          .map(key => key.publicKey);
        if (publicKeys.length === 0) {
          continue;
        }
        let mnemonic = mnemonics.get(account.seedFingerPrint);
        if (!mnemonic) {
          mnemonic = await getDecryptedMnemonic(account, password);
          mnemonics.set(account.seedFingerPrint, mnemonic);
        }
        const matches = pqKeyDerivation.matchDerivedKeys({
          mnemonic,
          seedFingerPrint: account.seedFingerPrint,
          pkh,
          publicKeys,
        });
        for (const match of matches) {
          const entry = synced.keyring.keys.find(
            key => key.publicKey === match.publicKey
          );
          if (!entry) {
            continue;
          }
          dispatch(
            accountsActions.addKeyringSecretKey({
              networkName: network.name,
              pkh,
              keyName: entry.name,
              encryptedSecretKey: await encrypt(match.secretKey, password),
            })
          );
          recovered += 1;
        }
      } catch {
        // Best effort: the manual `Recover keys` action remains available.
      }
    }

    return { recovered };
  };
};
