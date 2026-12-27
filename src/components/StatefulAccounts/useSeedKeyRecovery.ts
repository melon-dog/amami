import { type MnemonicAccount } from "@amami/core";
import { type Keyring } from "@amami/pq-crypto";
import {
  type DerivedPqKey,
  type RootState,
  accountsActions,
  derivedPqKeysOf,
  useAppDispatch,
  useSelectedNetwork,
} from "@amami/state";
import { encrypt } from "@amami/crypto";
import { useStore } from "react-redux";

import { deriveKeyringKey, deriveRescueKey } from "./pqKeyDerivation";

export type SeedKeyRecovery = {
  /** On-chain keys of this seed found in the derivation cache. */
  matched: number;
  /** Secrets actually stored on this device. */
  recovered: number;
};

export type SeedKeyRecoveryProgress = {
  done: number;
  total: number;
};

type PendingSecret = {
  pkh: string;
  keyName: string;
  derived: DerivedPqKey;
};

/**
 * Stores the secrets of the keys which the TZIP derivation cached for a seed
 * and which belong to the keyrings of its accounts on the selected network.
 * Existing secrets are never overwritten.
 */
export const useSeedKeyRecovery = () => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();
  const store = useStore<RootState>();

  return async ({
    mnemonic,
    seedFingerPrint,
    password,
    keyrings,
    onProgress,
    isCancelled,
  }: {
    mnemonic: string;
    seedFingerPrint: string;
    password: string;
    /** Keyrings to use instead of the cached ones, keyed by address. */
    keyrings?: Record<string, Keyring | undefined>;
    /** Called before encrypting and after each stored secret. */
    onProgress?: (progress: SeedKeyRecoveryProgress) => void;
    /** Stops the recovery between secrets when the caller is gone. */
    isCancelled?: () => boolean;
  }): Promise<SeedKeyRecovery> => {
    const state = store.getState();
    const cache = derivedPqKeysOf(state.settings, seedFingerPrint);
    if (cache.length === 0) {
      return { matched: 0, recovered: 0 };
    }
    const byPublicKey = new Map(cache.map(key => [key.publicKey, key]));
    const accounts = state.accounts.items.filter(
      (account): account is MnemonicAccount =>
        account.type === "mnemonic" &&
        account.seedFingerPrint === seedFingerPrint
    );
    let matched = 0;
    const pending: PendingSecret[] = [];

    for (const account of accounts) {
      const pkh = account.address.pkh;
      const keyring =
        keyrings?.[pkh] ??
        state.accounts.keyrings[network.name]?.[pkh]?.keyring ??
        account.keyring;
      if (!keyring) {
        continue;
      }
      const stored = state.accounts.keyringSecretKeys[network.name]?.[pkh] ?? {};
      for (const entry of keyring.keys) {
        const derived = byPublicKey.get(entry.publicKey);
        if (!derived) {
          continue;
        }
        matched += 1;
        if (stored[entry.name]) {
          continue;
        }
        pending.push({ pkh, keyName: entry.name, derived });
      }
    }

    if (pending.length === 0 || isCancelled?.()) {
      return { matched, recovered: 0 };
    }

    let recovered = 0;
    const total = pending.length;
    onProgress?.({ done: 0, total });
    for (const { pkh, keyName, derived } of pending) {
      if (isCancelled?.()) {
        break;
      }
      const material =
        derived.role === "rescue"
          ? deriveRescueKey({
              mnemonic,
              accountIndex: derived.accountIndex,
              keyIndex: derived.keyIndex,
            })
          : deriveKeyringKey({
              mnemonic,
              accountIndex: derived.accountIndex,
              scheme: derived.scheme,
              keyIndex: derived.keyIndex,
            });
      const encryptedSecretKey = await encrypt(material.secretKey, password);
      if (isCancelled?.()) {
        break;
      }
      dispatch(
        accountsActions.addKeyringSecretKey({
          networkName: network.name,
          pkh,
          keyName,
          encryptedSecretKey,
        })
      );
      recovered += 1;
      onProgress?.({ done: recovered, total });
    }

    return { matched, recovered };
  };
};
