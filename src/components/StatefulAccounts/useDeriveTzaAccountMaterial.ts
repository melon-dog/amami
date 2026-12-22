import {
  type RootState,
  nextSlip28AccountIndex,
  useAppDispatch,
} from "@amami/state";
import { CustomError } from "@amami/utils";
import { useCallback } from "react";
import { useStore } from "react-redux";

import {
  type DerivedTzaAccountMaterial,
  MAX_ACCOUNT_INDEX_SCAN,
  deriveTzaMaterial,
  recordTzaDerivation,
  recordTzaDerivedKeys,
} from "./deriveTzaMaterial";

/**
 * Derives a fresh seed-backed `tza` account: ML-DSA-44 default (tz5) signing
 * key, SLH-DSA rescue key and the deterministic salt. The SLIP-28 account
 * index and the key indices are recorded so the same seed rebuilds the
 * account.
 */
export const useDeriveTzaAccountMaterial = () => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();

  return useCallback(({
    mnemonic,
    seedFingerPrint,
  }: {
    mnemonic: string;
    seedFingerPrint: string;
  }): DerivedTzaAccountMaterial => {
    const start = nextSlip28AccountIndex(
      store.getState().settings,
      seedFingerPrint
    );

    for (
      let accountIndex = start;
      accountIndex < start + MAX_ACCOUNT_INDEX_SCAN;
      accountIndex++
    ) {
      const material = deriveTzaMaterial({ mnemonic, accountIndex });
      if (
        store
          .getState()
          .accounts.items.some(item => item.address.pkh === material.address)
      ) {
        continue;
      }

      recordTzaDerivation({
        dispatch,
        seedFingerPrint,
        pkh: material.address,
        accountIndex,
      });
      recordTzaDerivedKeys({ dispatch, seedFingerPrint, material });
      return material;
    }

    throw new CustomError(
      "Could not find a free SLIP-28 account index for this seed."
    );
  }, [dispatch, store]);
};
