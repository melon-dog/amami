import { blake2b } from "@noble/hashes/blake2.js";
import { concatBytes } from "@noble/hashes/utils.js";
import {
  deriveRescueKey,
  encodePublicKey,
  encodeSecretKey,
} from "@amami/pq-crypto";
import { mnemonicToSeedSync } from "bip39";

import { type RescueKeyMaterial } from "./rescueKeyInput";

/**
 * Provisional derivation, to be replaced by the SLIP-27/28 scheme of the
 * Tezos post-quantum key derivation TZIP once it is final. It is versioned so
 * previously derived keys can still be recovered by matching the on-chain
 * rescue public key.
 */
const PROVISIONAL_DOMAIN = "amami:rescue-key:provisional:v1";
const MAX_RESCUE_KEY_INDEX = 100;

const utf8 = (value: string) => new TextEncoder().encode(value);

export type RescueKeyDerivation = {
  id: string;
  derive: (params: {
    mnemonic: string;
    accountPkh: string;
    index: number;
  }) => RescueKeyMaterial;
};

const provisionalV1: RescueKeyDerivation = {
  id: "amami-provisional-v1",
  derive: ({ mnemonic, accountPkh, index }) => {
    const rescueSeed = blake2b(
      concatBytes(
        utf8(PROVISIONAL_DOMAIN),
        new Uint8Array(mnemonicToSeedSync(mnemonic)),
        utf8(accountPkh),
        utf8(String(index))
      ),
      { dkLen: 32 }
    );
    const pair = deriveRescueKey({ seed: rescueSeed });
    return {
      name: "rescue_key",
      scheme: "slh-dsa-sha2-128s",
      publicKey: encodePublicKey("slh-dsa-sha2-128s", pair.publicKey),
      secretKey: encodeSecretKey("slh-dsa-sha2-128s", {
        sk: pair.secretKey,
        pk: pair.publicKey,
      }),
    };
  },
};

/** Ordered from the current scheme to the legacy ones. */
export const RESCUE_KEY_DERIVATIONS: RescueKeyDerivation[] = [provisionalV1];

export const CURRENT_RESCUE_KEY_DERIVATION = provisionalV1;

/** Derives the rescue key at the next free index for a fresh keyring. */
export const deriveRescueKeyFromSeed = (params: {
  mnemonic: string;
  accountPkh: string;
  currentPublicKey?: string;
}): RescueKeyMaterial => {
  const { mnemonic, accountPkh, currentPublicKey } = params;
  let nextIndex = 0;
  if (currentPublicKey) {
    for (let index = 0; index < MAX_RESCUE_KEY_INDEX; index++) {
      const candidate = CURRENT_RESCUE_KEY_DERIVATION.derive({
        mnemonic,
        accountPkh,
        index,
      });
      if (candidate.publicKey === currentPublicKey) {
        nextIndex = index + 1;
        break;
      }
    }
  }
  return CURRENT_RESCUE_KEY_DERIVATION.derive({
    mnemonic,
    accountPkh,
    index: nextIndex,
  });
};

/** Finds the derivation (scheme and index) which produced an on-chain key. */
export const matchRescueKey = (params: {
  mnemonic: string;
  accountPkh: string;
  onChainPublicKey: string;
}): RescueKeyMaterial | undefined => {
  const { mnemonic, accountPkh, onChainPublicKey } = params;
  for (const derivation of RESCUE_KEY_DERIVATIONS) {
    for (let index = 0; index < MAX_RESCUE_KEY_INDEX; index++) {
      const candidate = derivation.derive({ mnemonic, accountPkh, index });
      if (candidate.publicKey === onChainPublicKey) {
        return candidate;
      }
    }
  }
  return undefined;
};

/** Same as {@link matchRescueKey}, against any of the given public keys. */
export const findDerivedRescueKey = (params: {
  mnemonic: string;
  accountPkh: string;
  publicKeys: string[];
}): RescueKeyMaterial | undefined => {
  const { mnemonic, accountPkh, publicKeys } = params;
  const wanted = new Set(publicKeys);
  for (const derivation of RESCUE_KEY_DERIVATIONS) {
    for (let index = 0; index < MAX_RESCUE_KEY_INDEX; index++) {
      const candidate = derivation.derive({ mnemonic, accountPkh, index });
      if (wanted.has(candidate.publicKey)) {
        return candidate;
      }
    }
  }
  return undefined;
};
