import {
  type RootState,
  nextKeyringKeyIndex,
  nextRescueKeyIndex,
  nextSlip28AccountIndex,
  settingsActions,
  useAppDispatch,
} from "@amami/state";
import { useStore } from "react-redux";

import {
  type PqScheme,
  deriveKeyringKey,
  deriveRescueKey,
} from "./pqKeyDerivation";
import { type RescueKeyMaterial } from "./rescueKeyInput";

/** Bounded account scan used when the SLIP-28 index of the account is unknown. */
const MAX_ACCOUNT_SCAN = 3;
const MAX_KEY_SCAN = 20;

/**
 * Derives rescue keys with the Tezos PQ HD derivation TZIP and keeps track of
 * the SLIP-28 account index and of the highest rescue key index given.
 */
export const usePqKeyDerivation = () => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  // Read the latest settings on every call: several derivations may happen in
  // one async run, before React re-renders the hook.
  const settings = () => store.getState().settings;

  const accountIndexFor = (seedFingerPrint: string, pkh: string): number => {
    const current = settings();
    const stored = current.slip28AccountIndices[seedFingerPrint]?.[pkh];
    if (stored !== undefined) {
      return stored;
    }
    const index = nextSlip28AccountIndex(current, seedFingerPrint);
    dispatch(
      settingsActions.assignSlip28AccountIndex({
        seedFingerPrint,
        pkh,
        index,
      })
    );
    return index;
  };

  /** Derives a fresh rescue key, never reusing an index. */
  const deriveNextRescueKey = ({
    mnemonic,
    seedFingerPrint,
    pkh,
  }: {
    mnemonic: string;
    seedFingerPrint: string;
    pkh: string;
  }): RescueKeyMaterial => {
    const accountIndex = accountIndexFor(seedFingerPrint, pkh);
    const keyIndex = nextRescueKeyIndex(settings(), pkh);
    const key = deriveRescueKey({ mnemonic, accountIndex, keyIndex });
    dispatch(settingsActions.recordRescueKeyIndex({ pkh, index: keyIndex }));
    return key;
  };

  /**
   * Finds the derivations which produced the on-chain keys of the account and
   * records the indices found. Only the schemes present in the keyring are
   * scanned, stopping as soon as every key of a scheme is found.
   */
  const matchDerivedKeys = ({
    mnemonic,
    seedFingerPrint,
    pkh,
    publicKeys,
  }: {
    mnemonic: string;
    seedFingerPrint: string;
    pkh: string;
    publicKeys: string[];
  }): RescueKeyMaterial[] => {
    const wanted = new Set(publicKeys);
    const wantedSlh = [...wanted].filter(key => key.startsWith("SLpk"));
    const wantedMl = [...wanted].filter(key => key.startsWith("mdpk"));
    const found = new Map<string, RescueKeyMaterial>();
    const storedAccount = settings().slip28AccountIndices[seedFingerPrint]?.[pkh];
    const accounts =
      storedAccount === undefined
        ? Array.from({ length: MAX_ACCOUNT_SCAN }, (_, index) => index)
        : [storedAccount];
    const slhComplete = () => wantedSlh.every(key => found.has(key));
    const mlComplete = () => wantedMl.every(key => found.has(key));
    const collect = (key: RescueKeyMaterial, onFound: () => void) => {
      if (wanted.has(key.publicKey) && !found.has(key.publicKey)) {
        found.set(key.publicKey, key);
        onFound();
      }
    };

    for (const accountIndex of accounts) {
      if (wantedSlh.length > 0 && !slhComplete()) {
        for (
          let keyIndex = 0;
          keyIndex < MAX_KEY_SCAN && !slhComplete();
          keyIndex++
        ) {
          collect(deriveRescueKey({ mnemonic, accountIndex, keyIndex }), () =>
            dispatch(
              settingsActions.recordRescueKeyIndex({ pkh, index: keyIndex })
            )
          );
        }
        for (
          let keyIndex = 0;
          keyIndex < MAX_KEY_SCAN && !slhComplete();
          keyIndex++
        ) {
          collect(
            deriveKeyringKey({
              mnemonic,
              accountIndex,
              scheme: "slh-dsa-sha2-128s",
              keyIndex,
            }),
            () =>
              dispatch(
                settingsActions.recordKeyringKeyIndex({
                  pkh,
                  scheme: "slh-dsa-sha2-128s",
                  index: keyIndex,
                })
              )
          );
        }
      }
      if (wantedMl.length > 0 && !mlComplete()) {
        for (
          let keyIndex = 0;
          keyIndex < MAX_KEY_SCAN && !mlComplete();
          keyIndex++
        ) {
          collect(
            deriveKeyringKey({
              mnemonic,
              accountIndex,
              scheme: "ml-dsa-44",
              keyIndex,
            }),
            () =>
              dispatch(
                settingsActions.recordKeyringKeyIndex({
                  pkh,
                  scheme: "ml-dsa-44",
                  index: keyIndex,
                })
              )
          );
        }
      }
      if (
        (wantedSlh.length === 0 || slhComplete()) &&
        (wantedMl.length === 0 || mlComplete())
      ) {
        if (found.size > 0) {
          dispatch(
            settingsActions.assignSlip28AccountIndex({
              seedFingerPrint,
              pkh,
              index: accountIndex,
            })
          );
        }
        break;
      }
    }
    return [...found.values()];
  };

  /** Derives a fresh keyring key for the scheme, never reusing an index. */
  const deriveNextKeyringKey = ({
    mnemonic,
    seedFingerPrint,
    pkh,
    scheme,
  }: {
    mnemonic: string;
    seedFingerPrint: string;
    pkh: string;
    scheme: PqScheme;
  }): RescueKeyMaterial => {
    const accountIndex = accountIndexFor(seedFingerPrint, pkh);
    const keyIndex = nextKeyringKeyIndex(settings(), pkh, scheme);
    const key = deriveKeyringKey({
      mnemonic,
      accountIndex,
      scheme,
      keyIndex,
    });
    dispatch(
      settingsActions.recordKeyringKeyIndex({ pkh, scheme, index: keyIndex })
    );
    return key;
  };

  return { deriveNextKeyringKey, deriveNextRescueKey, matchDerivedKeys };
};
