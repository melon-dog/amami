import {
  nextRescueKeyIndex,
  nextSlip28AccountIndex,
  settingsActions,
  useAppDispatch,
  useAppSelector,
} from "@amami/state";

import { deriveRescueKey as deriveTzipRescueKey } from "./pqKeyDerivation";
import { findDerivedRescueKey } from "./rescueKeyDerivation";
import { type RescueKeyMaterial } from "./rescueKeyInput";

/** Bounded account scan used when the SLIP-28 index of the account is unknown. */
const MAX_ACCOUNT_SCAN = 3;
const MAX_KEY_SCAN = 20;

/**
 * Derives rescue keys with the Tezos PQ HD derivation TZIP and keeps track of
 * the SLIP-28 account index and of the highest rescue key index given.
 */
export const useRescueKeyDerivation = () => {
  const settings = useAppSelector(state => state.settings);
  const dispatch = useAppDispatch();

  const accountIndexFor = (seedFingerPrint: string, pkh: string): number => {
    const stored = settings.slip28AccountIndices[seedFingerPrint]?.[pkh];
    if (stored !== undefined) {
      return stored;
    }
    const index = nextSlip28AccountIndex(settings, seedFingerPrint);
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
    const keyIndex = nextRescueKeyIndex(settings, pkh);
    const key = deriveTzipRescueKey({ mnemonic, accountIndex, keyIndex });
    dispatch(settingsActions.recordRescueKeyIndex({ pkh, index: keyIndex }));
    return key;
  };

  /**
   * Finds the derivation which produced an on-chain rescue key. The scheme
   * recorded for the account is tried first to keep the scan short.
   */
  const matchStoredRescueKey = ({
    mnemonic,
    seedFingerPrint,
    pkh,
    publicKeys,
  }: {
    mnemonic: string;
    seedFingerPrint: string;
    pkh: string;
    publicKeys: string[];
  }): RescueKeyMaterial | undefined => {
    const wanted = new Set(publicKeys);
    const storedAccount = settings.slip28AccountIndices[seedFingerPrint]?.[pkh];
    const scanTzip = () => {
      const accounts =
        storedAccount === undefined
          ? Array.from({ length: MAX_ACCOUNT_SCAN }, (_, index) => index)
          : [storedAccount];
      for (const accountIndex of accounts) {
        for (let keyIndex = 0; keyIndex < MAX_KEY_SCAN; keyIndex++) {
          const key = deriveTzipRescueKey({ mnemonic, accountIndex, keyIndex });
          if (wanted.has(key.publicKey)) {
            dispatch(
              settingsActions.assignSlip28AccountIndex({
                seedFingerPrint,
                pkh,
                index: accountIndex,
              })
            );
            dispatch(
              settingsActions.recordRescueKeyIndex({ pkh, index: keyIndex })
            );
            return key;
          }
        }
      }
      return undefined;
    };
    const scanProvisional = () =>
      findDerivedRescueKey({ mnemonic, accountPkh: pkh, publicKeys });

    const hasTzipRecord = settings.pqKeyIndices[pkh]?.rescue !== undefined;
    return hasTzipRecord
      ? (scanTzip() ?? scanProvisional())
      : (scanProvisional() ?? scanTzip());
  };

  return { deriveNextRescueKey, matchStoredRescueKey };
};
