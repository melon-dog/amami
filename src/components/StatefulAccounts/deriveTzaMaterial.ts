import {
  type AppDispatch,
  type ViennaGeneratedKey,
  settingsActions,
} from "@amami/state";
import { bytesToHex, deriveTzaAddress } from "@amami/tezos";

import {
  deriveKeyringKey,
  deriveRescueKey,
  deriveSlip21Seed,
  deriveTzaSalt,
} from "./pqKeyDerivation";

/** Bounded scan when the SLIP-28 index of the account is unknown. */
export const MAX_ACCOUNT_INDEX_SCAN = 20;

export type DerivedTzaAccountMaterial = {
  address: string;
  /** Hex salt of the counterfactual address. */
  salt: string;
  keys: ViennaGeneratedKey[];
  accountIndex: number;
  derivationPath: string;
  derivationPathTemplate: string;
};

/**
 * Derives the `tza` keyring of one SLIP-28 account index: ML-DSA-44 default
 * (tz5) signing key, SLH-DSA rescue key and the deterministic salt.
 */
export const deriveTzaMaterial = ({
  mnemonic,
  accountIndex,
}: {
  mnemonic: string;
  accountIndex: number;
}): DerivedTzaAccountMaterial => {
  // The group keeps a BIP32-style path so more accounts can be derived from
  // the same seed, but the tza default key is post-quantum.
  const derivationPath = `44'/1729'/${accountIndex}'/0'`;
  const derivationPathTemplate = "44'/1729'/?'/0'";
  // One PBKDF2 run for the whole keyring instead of one per SLIP-27 input.
  const seed = deriveSlip21Seed(mnemonic);
  const pq = deriveKeyringKey({
    mnemonic,
    accountIndex,
    scheme: "ml-dsa-44",
    keyIndex: 0,
    seed,
  });
  const rescue = deriveRescueKey({ mnemonic, accountIndex, keyIndex: 0, seed });
  const keys: ViennaGeneratedKey[] = [
    {
      name: "default",
      scheme: "ml-dsa-44",
      publicKey: pq.publicKey,
      secretKey: pq.secretKey,
    },
    {
      name: "rescue_key",
      scheme: "slh-dsa-sha2-128s",
      publicKey: rescue.publicKey,
      secretKey: rescue.secretKey,
    },
  ];
  const saltBytes = deriveTzaSalt({ mnemonic, accountIndex, seed });
  const address = deriveTzaAddress(
    keys.map(({ name, publicKey }) => ({ name, publicKey })),
    saltBytes
  );

  return {
    address,
    salt: bytesToHex(saltBytes),
    keys,
    accountIndex,
    derivationPath,
    derivationPathTemplate,
  };
};

/** Records the derived keys of a tza account in the seed key cache. */
export const recordTzaDerivedKeys = ({
  dispatch,
  seedFingerPrint,
  material,
}: {
  dispatch: AppDispatch;
  seedFingerPrint: string;
  material: DerivedTzaAccountMaterial;
}) => {
  for (const key of material.keys) {
    dispatch(
      settingsActions.recordDerivedPqKey({
        seedFingerPrint,
        key: {
          role: key.name === "rescue_key" ? "rescue" : "keyring",
          scheme: key.scheme as "ml-dsa-44" | "slh-dsa-sha2-128s",
          accountIndex: material.accountIndex,
          keyIndex: 0,
          publicKey: key.publicKey,
        },
      })
    );
  }
};

/** Records the derivation indices so the seed rebuilds the same keys. */
export const recordTzaDerivation = ({
  dispatch,
  seedFingerPrint,
  pkh,
  accountIndex,
}: {
  dispatch: AppDispatch;
  seedFingerPrint: string;
  pkh: string;
  accountIndex: number;
}) => {
  dispatch(
    settingsActions.assignSlip28AccountIndex({
      seedFingerPrint,
      pkh,
      index: accountIndex,
    })
  );
  dispatch(settingsActions.recordRescueKeyIndex({ pkh, index: 0 }));
  dispatch(
    settingsActions.recordKeyringKeyIndex({
      pkh,
      scheme: "ml-dsa-44",
      index: 0,
    })
  );
};
