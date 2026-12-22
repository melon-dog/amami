import { DEFAULT_ADDRESS_LABEL, type MnemonicAccount } from "@amami/core";
import {
  MAX_DERIVE_ACCOUNTS,
  type RootState,
  nextSlip28AccountIndex,
  useAppDispatch,
  useGetDecryptedMnemonic,
  useGetNextAvailableAccountLabels,
  useSaveImportedTzaAccounts,
} from "@amami/state";
import { CustomError } from "@amami/utils";
import { useStore } from "react-redux";

import {
  deriveTzaMaterial,
  recordTzaDerivation,
  recordTzaDerivedKeys,
} from "./deriveTzaMaterial";

/**
 * Derives new pending `tza` accounts from an existing seedphrase group, using
 * the next SLIP-28 account indices instead of classic derivation paths.
 */
export const useDeriveTzaAccounts = () => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const saveImportedTzaAccounts = useSaveImportedTzaAccounts();

  return async ({
    account,
    password,
    label,
    count,
  }: {
    account: MnemonicAccount;
    password: string;
    label: string;
    count: number;
  }): Promise<MnemonicAccount[]> => {
    if (!Number.isInteger(count) || count < 1 || count > MAX_DERIVE_ACCOUNTS) {
      throw new CustomError(
        `You can derive between 1 and ${MAX_DERIVE_ACCOUNTS} accounts at once.`
      );
    }
    const mnemonic = await getDecryptedMnemonic(account, password);
    const labels = getNextAvailableAccountLabels(label, count, {
      numbered: label === DEFAULT_ADDRESS_LABEL,
    });
    const entries: Array<
      ReturnType<typeof deriveTzaMaterial> & { pending: true; label: string }
    > = [];
    let accountIndex = nextSlip28AccountIndex(
      store.getState().settings,
      account.seedFingerPrint
    );

    while (entries.length < count) {
      const material = deriveTzaMaterial({ mnemonic, accountIndex });
      accountIndex += 1;
      if (
        store
          .getState()
          .accounts.items.some(item => item.address.pkh === material.address)
      ) {
        continue;
      }
      entries.push({
        ...material,
        pending: true,
        label: labels[entries.length],
      });
    }

    const stored = await saveImportedTzaAccounts({
      mnemonic,
      seedFingerPrint: account.seedFingerPrint,
      accounts: entries,
      password,
    });
    for (const entry of entries) {
      recordTzaDerivedKeys({
        dispatch,
        seedFingerPrint: account.seedFingerPrint,
        material: entry,
      });
      recordTzaDerivation({
        dispatch,
        seedFingerPrint: account.seedFingerPrint,
        pkh: entry.address,
        accountIndex: entry.accountIndex,
      });
    }

    return stored;
  };
};
