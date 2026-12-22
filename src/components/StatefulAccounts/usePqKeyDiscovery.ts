import { type MnemonicAccount } from "@amami/core";
import {
  type DerivedPqKey,
  type RootState,
  settingsActions,
  useAppDispatch,
  useSelectedNetwork,
} from "@amami/state";
import { useRef, useState } from "react";
import { useStore } from "react-redux";

import {
  type PqScheme,
  deriveKeyringKey,
  deriveRescueKey,
} from "./pqKeyDerivation";
import { accountIndexFor } from "./slip28AccountIndex";

export type PqScanProgress = {
  accountIndex: number;
  keyIndex: number;
  keysPerAccount: number;
  /** Keys completed in the whole scan, across accounts and seeds. */
  overallKeyIndex?: number;
  /** Keys planned for the whole scan, across accounts and seeds. */
  overallKeys?: number;
  derived: number;
  matched: number;
  address?: string;
  label?: string;
};

export type PqScanResult = {
  accounts: number;
  derived: number;
  matched: number;
  elapsedMs: number;
};

export const KEYS_PER_ACCOUNT = 60;
const MAX_KEY_INDEX = 20;

const pathId = (key: DerivedPqKey) =>
  `${key.role}:${key.scheme}:${key.accountIndex}:${key.keyIndex}`;

const yieldToUi = () =>
  new Promise<void>(resolve => {
    setTimeout(resolve, 0);
  });

const knownPublicKeys = (
  state: RootState,
  networkName: string,
  seedFingerPrint: string
): Set<string> => {
  const keys = new Set<string>();
  for (const account of state.accounts.items) {
    if (
      account.type !== "mnemonic" ||
      account.seedFingerPrint !== seedFingerPrint
    ) {
      continue;
    }
    const keyring =
      state.accounts.keyrings[networkName]?.[account.address.pkh]?.keyring ??
      account.keyring;
    keyring?.keys.forEach(key => keys.add(key.publicKey));
  }
  return keys;
};

/** All TZIP candidates of one account index, derived one at a time. */
function* deriveCandidates({
  mnemonic,
  accountIndex,
}: {
  mnemonic: string;
  accountIndex: number;
}): Generator<DerivedPqKey> {
  for (let keyIndex = 0; keyIndex < MAX_KEY_INDEX; keyIndex++) {
    yield {
      role: "rescue",
      scheme: "slh-dsa-sha2-128s",
      accountIndex,
      keyIndex,
      publicKey: deriveRescueKey({ mnemonic, accountIndex, keyIndex })
        .publicKey,
    };
  }
  for (const scheme of ["slh-dsa-sha2-128s", "ml-dsa-44"] as PqScheme[]) {
    for (let keyIndex = 0; keyIndex < MAX_KEY_INDEX; keyIndex++) {
      yield {
        role: "keyring",
        scheme,
        accountIndex,
        keyIndex,
        publicKey: deriveKeyringKey({
          mnemonic,
          accountIndex,
          scheme,
          keyIndex,
        }).publicKey,
      };
    }
  }
}

/**
 * Derives every TZIP key of a seed for each of its accounts (hidden ones
 * included). No early stop; only the keys which match a keyring are cached, so
 * the cache never grows with the candidates which are not in use.
 */
export const usePqKeyDiscovery = () => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const network = useSelectedNetwork();
  const [progress, setProgress] = useState<PqScanProgress>();
  const [isScanning, setIsScanning] = useState(false);
  const cancelledRef = useRef<boolean>(false);
  // Read through a function so control-flow analysis does not narrow the ref.
  const isCancelled = () => cancelledRef.current;

  const cancel = () => {
    cancelledRef.current = true;
  };

  const scan = async ({
    mnemonic,
    seedFingerPrint,
    extraPublicKeys,
    progressBase = { keyIndex: 0, derived: 0, matched: 0 },
    progressTotalKeys,
  }: {
    mnemonic: string;
    seedFingerPrint: string;
    /** Keys of a local keyring which may not be in the global state yet. */
    extraPublicKeys?: string[];
    /** Keys, derived and matched already completed by previous scans of the same run. */
    progressBase?: { keyIndex: number; derived: number; matched: number };
    /** Keys of the whole run; defaults to the keys of this scan. */
    progressTotalKeys?: number;
  }): Promise<PqScanResult> => {
    cancelledRef.current = false;
    setIsScanning(true);
    const startedAt = Date.now();
    const known = knownPublicKeys(
      store.getState(),
      network.name,
      seedFingerPrint
    );
    extraPublicKeys?.forEach(publicKey => known.add(publicKey));
    // Keep every cached key while scanning: the cache is only reconciled with
    // the keyrings once the whole scan completes, so a cancelled or failed
    // scan never drops entries.
    const byPath = new Map<string, DerivedPqKey>(
      (store.getState().settings.pqDerivedKeys[seedFingerPrint] ?? []).map(
        key => [pathId(key), key]
      )
    );
    let derived = 0;
    let matched = 0;
    let accounts = 0;

    const seedAccounts = store
      .getState()
      .accounts.items.filter(
        (item): item is MnemonicAccount =>
          item.type === "mnemonic" &&
          item.seedFingerPrint === seedFingerPrint
      );
    const accountByIndex = new Map<
      number,
      { pkh: string; label: string }
    >();
    for (const account of seedAccounts) {
      const index = accountIndexFor(
        store.getState().settings,
        dispatch,
        seedFingerPrint,
        account.address.pkh
      );
      if (!accountByIndex.has(index)) {
        accountByIndex.set(index, {
          pkh: account.address.pkh,
          label: account.label,
        });
      }
    }
    const accountIndices = [...accountByIndex.keys()];
    const overallKeys =
      progressTotalKeys ??
      progressBase.keyIndex + accountIndices.length * KEYS_PER_ACCOUNT;
    let overallDone = 0;

    try {
      for (const accountIndex of accountIndices) {
        let keyIndex = 0;
        for (const entry of deriveCandidates({ mnemonic, accountIndex })) {
          if (isCancelled()) {
            break;
          }
          await yieldToUi();
          derived += 1;
          keyIndex += 1;
          overallDone += 1;
          if (known.has(entry.publicKey)) {
            byPath.set(pathId(entry), entry);
            matched += 1;
          }
          setProgress({
            accountIndex,
            ...accountByIndex.get(accountIndex),
            keyIndex,
            keysPerAccount: KEYS_PER_ACCOUNT,
            overallKeyIndex: progressBase.keyIndex + overallDone,
            overallKeys,
            derived: progressBase.derived + derived,
            matched: progressBase.matched + matched,
          });
        }
        accounts += 1;
        dispatch(
          settingsActions.recordDerivedPqKeys({
            seedFingerPrint,
            keys: [...byPath.values()],
          })
        );
        if (isCancelled()) {
          break;
        }
      }
    } finally {
      setIsScanning(false);
    }

    if (!isCancelled()) {
      // Reconcile the cache with the current keyrings only after a complete
      // scan: entries which no longer belong to any keyring are dead weight.
      const pruned = [...byPath.values()].filter(key =>
        known.has(key.publicKey)
      );
      if (pruned.length !== byPath.size) {
        dispatch(
          settingsActions.recordDerivedPqKeys({
            seedFingerPrint,
            keys: pruned,
          })
        );
      }
    }

    return {
      accounts,
      derived,
      matched,
      elapsedMs: Date.now() - startedAt,
    };
  };

  const clearProgress = () => setProgress(undefined);

  return { cancel, clearProgress, isScanning, progress, scan };
};
