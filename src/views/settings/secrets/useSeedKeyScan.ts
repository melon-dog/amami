import { type MnemonicAccount } from "@amami/core";
import {
  useAppSelector,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useSyncAccountKeyring,
} from "@amami/state";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { KEYS_PER_ACCOUNT, usePqKeyDiscovery } from "../../../components/StatefulAccounts/usePqKeyDiscovery";
import {
  type SeedKeyRecoveryProgress,
  useSeedKeyRecovery,
} from "../../../components/StatefulAccounts/useSeedKeyRecovery";
import { type WalletSecretEntry } from "./useWalletSecrets";

/**
 * Drives the "scan keys from seed" action: refreshes each seed's keyrings,
 * derives candidate keys and stores the ones matching on-chain keyrings.
 */
export const useSeedKeyScan = ({
  liveEntries,
  password,
}: {
  liveEntries: WalletSecretEntry[];
  password: string;
}) => {
  const accounts = useAppSelector(state => state.accounts.items);
  const network = useSelectedNetwork();
  const syncAccountKeyring = useSyncAccountKeyring();
  const getDecryptedMnemonic = useGetDecryptedMnemonic();
  const { scan, cancel, clearProgress, progress } = usePqKeyDiscovery();
  const recoverMatchedKeys = useSeedKeyRecovery();
  const [seedIndex, setSeedIndex] = useState<number>();
  const [scanSummary, setScanSummary] = useState<string>();
  const [isScanAll, setIsScanAll] = useState(false);
  const [recoveryProgress, setRecoveryProgress] =
    useState<SeedKeyRecoveryProgress>();
  const cancelRef = useRef(cancel);
  cancelRef.current = cancel;
  const cancelledRef = useRef(false);
  // Read through a function so control-flow analysis does not narrow the ref.
  const isCancelled = () => cancelledRef.current;

  useEffect(
    () => () => {
      cancelledRef.current = true;
      cancelRef.current();
    },
    []
  );

  const mnemonicAccounts = useMemo(
    () =>
      accounts.filter(
        (account): account is MnemonicAccount => account.type === "mnemonic"
      ),
    [accounts]
  );
  const seeds = useMemo(
    () => [...new Set(mnemonicAccounts.map(a => a.seedFingerPrint))],
    [mnemonicAccounts]
  );

  const startScan = useCallback(async () => {
    cancelledRef.current = false;
    setScanSummary(undefined);
    setRecoveryProgress(undefined);
    setIsScanAll(true);
    let matched = 0;
    let recovered = 0;
    let elapsedMs = 0;
    // One bar for every account of every seed, not one per seed.
    const progressTotalKeys = mnemonicAccounts.length * KEYS_PER_ACCOUNT;
    let progressBase = { keyIndex: 0, derived: 0, matched: 0 };
    try {
      for (let index = 0; index < seeds.length; index++) {
        if (isCancelled()) {
          break;
        }
        const seed = seeds[index];
        const account = mnemonicAccounts.find(a => a.seedFingerPrint === seed);
        if (!account) {
          continue;
        }
        const seedAccounts = mnemonicAccounts.filter(
          candidate => candidate.seedFingerPrint === seed
        );
        setSeedIndex(index);
        try {
          // The matching is scoped to the selected network, so refresh the
          // keyrings of the seed first (best effort, like Manage keyring).
          for (const groupAccount of seedAccounts) {
            if (isCancelled()) {
              break;
            }
            await syncAccountKeyring(groupAccount, network).catch(() => undefined);
          }
          if (isCancelled()) {
            break;
          }
          const mnemonic = await getDecryptedMnemonic(account, password);
          if (isCancelled()) {
            break;
          }
          const result = await scan({
            mnemonic,
            seedFingerPrint: seed,
            progressBase,
            progressTotalKeys,
          });
          if (isCancelled()) {
            break;
          }
          progressBase = {
            keyIndex:
              progressBase.keyIndex + seedAccounts.length * KEYS_PER_ACCOUNT,
            derived: progressBase.derived + result.derived,
            matched: progressBase.matched + result.matched,
          };
          matched += result.matched;
          elapsedMs += result.elapsedMs;
          try {
            const recovery = await recoverMatchedKeys({
              mnemonic,
              seedFingerPrint: seed,
              password,
              onProgress: setRecoveryProgress,
              isCancelled,
            });
            recovered += recovery.recovered;
          } finally {
            setRecoveryProgress(undefined);
          }
        } catch {
          // A seed which cannot be decrypted is skipped.
        }
      }
      if (!isCancelled()) {
        setSeedIndex(undefined);
        setIsScanAll(false);
        setScanSummary(
          `${matched} key(s) matched · ${recovered} recovered across ${seeds.length} seed(s) in ${(elapsedMs / 1000).toFixed(1)} s.`
        );
      }
    } finally {
      setRecoveryProgress(undefined);
      clearProgress();
    }
  }, [
    clearProgress,
    getDecryptedMnemonic,
    mnemonicAccounts,
    network,
    password,
    recoverMatchedKeys,
    scan,
    seeds,
    syncAccountKeyring,
  ]);

  return {
    entries: liveEntries,
    hasSeeds: seeds.length > 0,
    isScanAll,
    progress,
    recoveryProgress,
    scanSummary,
    seedCount: seeds.length,
    seedIndex,
    startScan,
  };
};
