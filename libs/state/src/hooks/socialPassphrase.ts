import { type MnemonicAccount } from "@amami/core";
import { decrypt, encrypt } from "@amami/crypto";
import { type SocialProviderId, deriveSocialMnemonic } from "@amami/social-auth";
import { defaultDerivationPathTemplate } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { useCallback, useMemo } from "react";

import { useRestoreRevealedMnemonicAccounts } from "./mnemonic";
import { useSelectedNetwork } from "./network";
import { useAppDispatch } from "./useAppDispatch";
import { useAppSelector } from "./useAppSelector";
import { accountsActions } from "../slices";

export const useEncryptedSocialPassphrase = () =>
  useAppSelector(state => state.accounts.socialPassphrase);

export const useIsSocialPassphraseSet = () => !!useEncryptedSocialPassphrase();

export const useSaveSocialPassphrase = () => {
  const dispatch = useAppDispatch();

  return useCallback(
    async (passphrase: string, password: string) => {
      const encrypted = await encrypt(passphrase, password);
      dispatch(accountsActions.setSocialPassphrase({ encrypted }));
      return encrypted;
    },
    [dispatch]
  );
};

export const useRevealSocialPassphrase = () => {
  const encrypted = useEncryptedSocialPassphrase();

  return useCallback(
    async (password: string) => {
      if (!encrypted) {
        throw new CustomError("No social passphrase is configured.");
      }
      return decrypt(encrypted, password);
    },
    [encrypted]
  );
};

export const useSocialAccounts = () => {
  const items = useAppSelector(state => state.accounts.items);

  return useMemo(
    () =>
      items.filter(
        (account): account is MnemonicAccount =>
          account.type === "mnemonic" && !!account.socialProvider && !!account.socialId
      ),
    [items]
  );
};

/**
 * Whether the wallet already contains an account derived from the given
 * provider identity. Deriving it again would produce the same seed and
 * duplicate addresses, so the onboarding rejects it instead.
 */
export const useSocialAccountExists = () => {
  const socialAccounts = useSocialAccounts();

  return useCallback(
    (provider: SocialProviderId, socialId: string) =>
      socialAccounts.some(
        account => account.socialProvider === provider && account.socialId === socialId
      ),
    [socialAccounts]
  );
};

/**
 * Creates the deterministic mnemonic account group for a social identity.
 *
 * The social passphrase is stored encrypted with the master password, and the
 * provider identity is stored on the primary account so the group can be
 * rebuilt after a passphrase change.
 */
export const useRestoreSocialAccount = () => {
  const network = useSelectedNetwork();
  const restoreRevealedMnemonicAccounts = useRestoreRevealedMnemonicAccounts();
  const saveSocialPassphrase = useSaveSocialPassphrase();
  const dispatch = useAppDispatch();

  return async ({
    mnemonic,
    password,
    label,
    provider,
    socialId,
    passphrase,
  }: {
    mnemonic: string;
    password: string;
    label: string;
    provider: SocialProviderId;
    socialId: string;
    passphrase: string;
  }) => {
    const revealedAccounts = await restoreRevealedMnemonicAccounts({
      mnemonic,
      network,
      derivationPathTemplate: defaultDerivationPathTemplate,
      label,
      curve: "ed25519",
    });
    const socialAccounts = revealedAccounts.map(account => ({
      ...account,
      socialProvider: provider,
      socialId,
    }));
    const encryptedMnemonic = await encrypt(mnemonic, password);

    await saveSocialPassphrase(passphrase, password);
    dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: socialAccounts[0].seedFingerPrint,
        accounts: socialAccounts,
        encryptedMnemonic,
      })
    );

    return socialAccounts;
  };
};

type SocialSeedGroup = {
  oldSeedFingerPrint: string;
  primary: MnemonicAccount;
};

/**
 * Rebuilds every social account from its provider identity and the new
 * passphrase.
 *
 * The old social seed groups are removed. Their addresses change, so callers
 * must warn the user that any funds on the old addresses have to be moved
 * (and/or backed up) before changing the passphrase.
 */
export const useReconstructSocialAccounts = () => {
  const network = useSelectedNetwork();
  const restoreRevealedMnemonicAccounts = useRestoreRevealedMnemonicAccounts();
  const saveSocialPassphrase = useSaveSocialPassphrase();
  const socialAccounts = useSocialAccounts();
  const dispatch = useAppDispatch();

  return async ({
    newPassphrase,
    masterPassword,
    onDeleted,
  }: {
    newPassphrase: string;
    masterPassword: string;
    onDeleted?: (accounts: SocialSeedGroup[]) => void;
  }) => {
    const groups = new Map<string, SocialSeedGroup>();

    for (const account of socialAccounts) {
      if (!groups.has(account.seedFingerPrint)) {
        groups.set(account.seedFingerPrint, {
          oldSeedFingerPrint: account.seedFingerPrint,
          primary: account,
        });
      }
    }

    // Derive every new mnemonic before touching the store, so a derivation
    // failure cannot leave the wallet without its old social accounts.
    const derivedGroups = await Promise.all(
      Array.from(groups.values()).map(async group => ({
        group,
        mnemonic: await deriveSocialMnemonic({
          provider: group.primary.socialProvider!,
          userId: group.primary.socialId!,
          passphrase: newPassphrase,
        }),
      }))
    );

    const newAccounts: MnemonicAccount[] = [];

    await saveSocialPassphrase(newPassphrase, masterPassword);

    // Remove the old groups before restoring, so the rebuilt accounts get
    // their original labels (without " 2" suffixes).
    for (const { group } of derivedGroups) {
      dispatch(accountsActions.removeMnemonicAndAccounts({ fingerPrint: group.oldSeedFingerPrint }));
    }

    for (const { group, mnemonic } of derivedGroups) {
      const revealedAccounts = await restoreRevealedMnemonicAccounts({
        mnemonic,
        network,
        derivationPathTemplate: defaultDerivationPathTemplate,
        label: group.primary.label,
        curve: "ed25519",
      });
      const socialSeedAccounts = revealedAccounts.map(account => ({
        ...account,
        socialProvider: group.primary.socialProvider,
        socialId: group.primary.socialId,
      }));
      const encryptedMnemonic = await encrypt(mnemonic, masterPassword);

      dispatch(
        accountsActions.addMnemonicAccounts({
          seedFingerprint: socialSeedAccounts[0].seedFingerPrint,
          accounts: socialSeedAccounts,
          encryptedMnemonic,
        })
      );
      newAccounts.push(...socialSeedAccounts);
    }

    if (newAccounts.length > 0) {
      dispatch(accountsActions.setDefaultAccount());
      dispatch(accountsActions.setCurrent(newAccounts[0].address.pkh));
    }

    onDeleted?.(Array.from(groups.values()));
    return newAccounts;
  };
};
