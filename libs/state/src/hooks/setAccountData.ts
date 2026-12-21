import {
  DEFAULT_ADDRESS_LABEL,
  type ImplicitAccount,
  type LedgerAccount,
  type MnemonicAccount,
  type SecretKeyAccount,
} from "@amami/core";
import { decrypt, encrypt } from "@amami/crypto";
import { derivePublicKeyPair, getDerivationPathNextIndex, makeDerivationPath } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { type Curves } from "@taquito/signer";
import { useDispatch } from "react-redux";

import {
  useGetAccountsByFingerPrint,
  useGetAccountsByType,
  useImplicitAccounts,
  useSeedPhrases,
} from "./getAccountData";
import { useGetNextAvailableAccountLabels } from "./labels";
import { useRestoreRevealedMnemonicAccounts } from "./mnemonic";
import { useSelectedNetwork } from "./network";
import { useRemoveDependenciesAndMultisigs } from "./removeAccountDependencies";
import { useAppDispatch } from "./useAppDispatch";
import { accountsActions } from "../slices";
import {
  type PreparedSecretKeyAccount,
  restoreFromSecretKey,
  savePreparedSecretKeyAccount,
} from "../thunks";

const { removeMnemonicAndAccounts, removeNonMnemonicAccounts, addAccount } = accountsActions;

/**
 * Restores accounts from a mnemonic group when it's being added by an existing seedphrase.
 *
 * Creates some revealed mnemonic accounts matching given {@link derivationPath},
 * or, if no accounts were revealed, an account with the smallest derivation path (accountIndex = 0).
 * Check {@link useRestoreRevealedMnemonicAccounts} for logic of restoring revealed accounts.
 *
 * Restored accounts and their encrypted mnemonic are added to the {@link accountsSlice}.
 *
 * @param mnemonic - Space separated words making a BIP39 seed phrase.
 * @param password - User's password, used for encrypting mnemonic.
 * @param derivationPathTemplate - Path pattern for the account group that's being added.
 * @param label - Account group prefix.
 */
export const useRestoreFromMnemonic = () => {
  const network = useSelectedNetwork();
  const restoreRevealedMnemonicAccounts = useRestoreRevealedMnemonicAccounts();
  const dispatch = useDispatch();

  return async ({
    mnemonic,
    password,
    derivationPathTemplate,
    derivationPath,
    label,
    curve,
    isVerified = true,
  }: {
    mnemonic: string;
    password: string;
    derivationPath?: string;
    derivationPathTemplate: string;
    label: string;
    curve: Curves;
    isVerified?: boolean;
  }) => {
    const accounts = await restoreRevealedMnemonicAccounts({
      mnemonic,
      network,
      derivationPathTemplate,
      derivationPath,
      label,
      curve,
      isVerified,
    });
    const encryptedMnemonic = await encrypt(mnemonic, password);

    dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: accounts[0].seedFingerPrint,
        accounts,
        encryptedMnemonic,
      })
    );

    return accounts;
  };
};

/** Maximum number of accounts derived in one batch. */
export const MAX_DERIVE_ACCOUNTS = 20;

/**
 * Adds several accounts to a mnemonic group.
 *
 * The accounts are not guaranteed to not have been used before.
 * They could have been revealed (and used) in the past but skipped after deleting a group and restoring it after.
 *
 * @param fingerPrint - Hash of the mnemonic. Generated with {@link generateHash}. We use it to group together accounts derived from the same mnemonic
 * @param password - User's password, used for decrypting the mnemonic.
 * @param label - Account name prefix, used to create unique account names.
 * @param count - Number of accounts to derive, from 1 to {@link MAX_DERIVE_ACCOUNTS}.
 * @param derivationPath - Derivation path for the accounts that are being added.
 */
export const useDeriveMnemonicAccounts = () => {
  const encryptedMnemonics = useSeedPhrases();
  const implicitAccounts = useImplicitAccounts();
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const dispatch = useDispatch();

  return async ({
    fingerPrint,
    password,
    label,
    count = 1,
    derivationPath,
    curve,
  }: {
    fingerPrint: string;
    password: string;
    label: string;
    count?: number;
    derivationPath?: string;
    curve?: Curves;
  }): Promise<MnemonicAccount[]> => {
    if (!Number.isInteger(count) || count < 1 || count > MAX_DERIVE_ACCOUNTS) {
      throw new CustomError(
        `You can derive between 1 and ${MAX_DERIVE_ACCOUNTS} accounts at once.`
      );
    }
    const encryptedSeedphrase = encryptedMnemonics[fingerPrint];
    if (!encryptedSeedphrase) {
      throw new CustomError(`No seedphrase found with fingerprint: ${fingerPrint}`);
    }
    const seedphrase = await decrypt(encryptedSeedphrase, password);

    const existingGroupAccounts = implicitAccounts.filter(
      (acc): acc is MnemonicAccount =>
        acc.type === "mnemonic" && acc.seedFingerPrint === fingerPrint
    );
    // Decision: each mnemonic group uses a single curve. Derived accounts inherit the
    // group's curve; restoring the same seed with another curve requires importing it
    // again as a separate group. The optional `curve` argument is intentionally kept,
    // but the UI does not pass it.
    // Newly derived accounts use a derivation path in the same pattern as the first account
    const { derivationPathTemplate, curve: existingCurve } = existingGroupAccounts[0];

    // We can only delete the whole group, so skipped indexes are not possible.
    const nextIndex = getDerivationPathNextIndex(
      existingGroupAccounts[existingGroupAccounts.length - 1].derivationPath,
      derivationPathTemplate
    );
    const nextCurve = curve || existingCurve;
    const labels = getNextAvailableAccountLabels(label, count, {
      numbered: label === DEFAULT_ADDRESS_LABEL,
    });

    const accounts: MnemonicAccount[] = [];
    for (let offset = 0; offset < count; offset++) {
      const accountDerivationPath = makeDerivationPath(
        derivationPathTemplate,
        nextIndex + offset,
        derivationPath
      );
      const { pk, pkh } = await derivePublicKeyPair(
        seedphrase,
        accountDerivationPath,
        nextCurve
      );
      accounts.push({
        type: "mnemonic",
        curve: nextCurve,
        pk,
        address: { type: "implicit", pkh },
        derivationPath: accountDerivationPath,
        seedFingerPrint: fingerPrint,
        derivationPathTemplate,
        label: labels[offset],
        isVerified: true,
      });
    }

    for (const account of accounts) {
      dispatch(accountsActions.addAccount(account));
    }

    return accounts;
  };
};

/** Derives a single account; kept for callers which do not need a batch. */
export const useDeriveMnemonicAccount = () => {
  const deriveAccounts = useDeriveMnemonicAccounts();

  return async (params: {
    fingerPrint: string;
    password: string;
    label: string;
    derivationPath?: string;
    curve?: Curves;
  }): Promise<MnemonicAccount> =>
    (await deriveAccounts({ ...params, count: 1 }))[0];
};

export const useRestoreFromSecretKey = () => {
  const dispatch = useAppDispatch();

  return (secretKey: string, password: string, label: string) =>
    dispatch(
      restoreFromSecretKey({
        secretKey,
        password,
        label,
      })
    );
};

export const useSavePreparedSecretKeyAccount = () => {
  const dispatch = useAppDispatch();

  return (prepared: PreparedSecretKeyAccount) =>
    dispatch(savePreparedSecretKeyAccount(prepared));
};

export const useRestoreLedger = () => {
  const dispatch = useAppDispatch();

  return (account: LedgerAccount) => dispatch(addAccount(account));
};

/**
 * Hook for removing all accounts from mnemonic group by a given fingerprint.
 *
 * Also removes accounts' dependencies and obsolete multisigs.
 */
export const useRemoveMnemonic = () => {
  const dispatch = useAppDispatch();
  const getAccountsByFingerPrint = useGetAccountsByFingerPrint();
  const removeDependenciesAndMultisigs = useRemoveDependenciesAndMultisigs();

  return (fingerPrint: string) => {
    removeDependenciesAndMultisigs(getAccountsByFingerPrint(fingerPrint));

    dispatch(
      removeMnemonicAndAccounts({
        fingerPrint,
      })
    );
  };
};

/**
 * Hook for removing all accounts of a given type.
 *
 * Also removes accounts' dependencies and obsolete multisigs.
 */
export const useRemoveNonMnemonic = () => {
  const dispatch = useAppDispatch();
  const getAccountsByType = useGetAccountsByType();
  const removeDependenciesAndMultisigs = useRemoveDependenciesAndMultisigs();

  return (accountType: ImplicitAccount["type"]) => {
    removeDependenciesAndMultisigs(getAccountsByType(accountType));

    dispatch(
      removeNonMnemonicAccounts({
        accountType,
      })
    );
  };
};

/**
 * Hook for removing single account.
 *
 * Also removes account's dependencies and obsolete multisigs.
 */
export const useRemoveAccount = () => {
  const dispatch = useAppDispatch();
  const removeDependenciesAndMultisigs = useRemoveDependenciesAndMultisigs();

  return (account: LedgerAccount | SecretKeyAccount) => {
    removeDependenciesAndMultisigs([account]);

    dispatch(accountsActions.removeAccount(account));
  };
};
