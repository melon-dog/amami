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

export type PqScanProgress = {
  accountIndex: number;
  keyIndex: number;
  keysPerAccount: number;
  derived: number;
  matched: number;
};

export type PqScanResult = {
  accounts: number;
  derived: number;
  matched: number;
  elapsedMs: number;
};

const KEYS_PER_ACCOUNT = 60;
const MAX_KEY_INDEX = 20;
const MAX_ACCOUNT_INDEX = 20;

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
 * Derives and caches every TZIP key of a seed, account by account, until an
 * account has no key matching a local keyring. No early stop within an account.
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
  }: {
    mnemonic: string;
    seedFingerPrint: string;
  }): Promise<PqScanResult> => {
    cancelledRef.current = false;
    setIsScanning(true);
    const startedAt = Date.now();
    const known = knownPublicKeys(
      store.getState(),
      network.name,
      seedFingerPrint
    );
    const keys: DerivedPqKey[] = [];
    let matched = 0;
    let accounts = 0;

    try {
      for (
        let accountIndex = 0;
        accountIndex < MAX_ACCOUNT_INDEX;
        accountIndex++
      ) {
        let accountMatched = 0;
        let keyIndex = 0;
        for (const entry of deriveCandidates({ mnemonic, accountIndex })) {
          if (isCancelled()) {
            break;
          }
          await yieldToUi();
          keys.push(entry);
          keyIndex += 1;
          if (known.has(entry.publicKey)) {
            matched += 1;
            accountMatched += 1;
          }
          setProgress({
            accountIndex,
            keyIndex,
            keysPerAccount: KEYS_PER_ACCOUNT,
            derived: keys.length,
            matched,
          });
        }
        accounts += 1;
        dispatch(
          settingsActions.recordDerivedPqKeys({
            seedFingerPrint,
            keys: [...keys],
          })
        );
        if (isCancelled() || accountMatched === 0) {
          break;
        }
      }
    } finally {
      setIsScanning(false);
      setProgress(undefined);
    }

    return { accounts, derived: keys.length, matched, elapsedMs: Date.now() - startedAt };
  };

  return { cancel, isScanning, progress, scan };
};
