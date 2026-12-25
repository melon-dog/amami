import { type MnemonicAccount } from "@amami/core";
import {
  useAppSelector,
  useGetDecryptedMnemonic,
  useSelectedNetwork,
  useSyncAccountKeyring,
} from "@amami/state";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { KEYS_PER_ACCOUNT, usePqKeyDiscovery } from "../../../components/StatefulAccounts/usePqKeyDiscovery";
import { useSeedKeyRecovery } from "../../../components/StatefulAccounts/useSeedKeyRecovery";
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
  // Keep the list stable while the scan stores secrets, then refresh once.
  const [frozenEntries, setFrozenEntries] = useState<WalletSecretEntry[]>();
  const cancelRef = useRef(cancel);
  cancelRef.current = cancel;

  useEffect(
    () => () => {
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
    setScanSummary(undefined);
    setFrozenEntries(liveEntries);
    setIsScanAll(true);
    let matched = 0;
    let recovered = 0;
    let elapsedMs = 0;
    // One bar for every account of every seed, not one per seed.
    const progressTotalKeys = mnemonicAccounts.length * KEYS_PER_ACCOUNT;
    let progressBase = { keyIndex: 0, derived: 0, matched: 0 };
    try {
      for (let index = 0; index < seeds.length; index++) {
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
            await syncAccountKeyring(groupAccount, network).catch(() => undefined);
          }
          const mnemonic = await getDecryptedMnemonic(account, password);
          const result = await scan({
            mnemonic,
            seedFingerPrint: seed,
            progressBase,
            progressTotalKeys,
          });
          progressBase = {
            keyIndex:
              progressBase.keyIndex + seedAccounts.length * KEYS_PER_ACCOUNT,
            derived: progressBase.derived + result.derived,
            matched: progressBase.matched + result.matched,
          };
          matched += result.matched;
          elapsedMs += result.elapsedMs;
          const recovery = await recoverMatchedKeys({
            mnemonic,
            seedFingerPrint: seed,
            password,
          });
          recovered += recovery.recovered;
        } catch {
          // A seed which cannot be decrypted is skipped.
        }
      }
      setSeedIndex(undefined);
      setIsScanAll(false);
      setScanSummary(
        `${matched} key(s) matched · ${recovered} recovered across ${seeds.length} seed(s) in ${(elapsedMs / 1000).toFixed(1)} s.`
      );
    } finally {
      setFrozenEntries(undefined);
      clearProgress();
    }
  }, [
    clearProgress,
    getDecryptedMnemonic,
    liveEntries,
    mnemonicAccounts,
    network,
    password,
    recoverMatchedKeys,
    scan,
    seeds,
    syncAccountKeyring,
  ]);

  return {
    entries: frozenEntries ?? liveEntries,
    hasSeeds: seeds.length > 0,
    isScanAll,
    progress,
    scanSummary,
    seedCount: seeds.length,
    seedIndex,
    startScan,
  };
};
