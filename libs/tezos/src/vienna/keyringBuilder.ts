import {
  DUPLICATE_KEYRING_NAME_ERROR,
  INVALID_KEYRING_NAME_ERROR,
  INVALID_RESCUE_KEY_SCHEME_ERROR,
  type KeyringEntry,
  assertValidKeyring,
  isValidKeyName,
} from "@amami/pq-crypto";
import { CustomError } from "@amami/utils";

import {
  type Bytes,
  type ViennaKeyScheme,
  encodeSignatureRaw,
  publicKeyScheme,
} from "./codec";
import {
  type KeyringParameterEntry,
  deriveTzaAddress,
  initialKeyringMicheline,
  keyringParameterEntryMicheline,
  keyringSetKeysMicheline,
} from "./keyring";
import { signKeyringProof } from "./keyringProof";
import { type SecretKeyInput } from "./signing";

export type KeyringSecretEntry = KeyringEntry & {
  secretKey: SecretKeyInput;
};

export type ProvenKeyringMaterialEntry = {
  name: string;
  scheme: ViennaKeyScheme;
  publicKey: string;
  secretKey: SecretKeyInput;
  proof: Bytes;
  proofEncoded: string;
};

const keyringEntryOf = ({
  name,
  scheme,
  publicKey,
}: KeyringSecretEntry): KeyringEntry => ({ name, scheme, publicKey });

const validateKeyMaterials = (
  keys: KeyringSecretEntry[],
  requireCompleteKeyring: boolean
) => {
  if (requireCompleteKeyring) {
    assertValidKeyring({ keys: keys.map(keyringEntryOf) });
  } else {
    if (keys.length === 0) {
      throw new CustomError("At least one key is required.");
    }
    const names = new Set<string>();
    for (const key of keys) {
      if (!isValidKeyName(key.name)) {
        throw new CustomError(INVALID_KEYRING_NAME_ERROR);
      }
      if (names.has(key.name)) {
        throw new CustomError(DUPLICATE_KEYRING_NAME_ERROR);
      }
      names.add(key.name);
    }
  }
  for (const key of keys) {
    const publicScheme = publicKeyScheme(key.publicKey);
    if (publicScheme !== key.scheme) {
      throw new CustomError(
        `Key ${key.name} is declared as ${key.scheme} but its public key is ${publicScheme}.`
      );
    }
    if (key.name === "rescue_key" && key.scheme !== "slh-dsa-sha2-128s") {
      throw new CustomError(INVALID_RESCUE_KEY_SCHEME_ERROR);
    }
  }
};

/**
 * Produces the proof of possession for each key over the keyring proof
 * message bound to `source` and `chainId`.
 */
export const proveKeyringEntries = async ({
  chainId,
  source,
  keys,
  requireCompleteKeyring = false,
}: {
  chainId: string;
  source: string;
  keys: KeyringSecretEntry[];
  requireCompleteKeyring?: boolean;
}): Promise<ProvenKeyringMaterialEntry[]> => {
  validateKeyMaterials(keys, requireCompleteKeyring);
  return Promise.all(
    keys.map(async key => {
      const scheme = key.scheme as ViennaKeyScheme;
      const proof = await signKeyringProof({
        scheme,
        secretKey: key.secretKey,
        chainId,
        source,
        publicKey: key.publicKey,
      });
      return {
        name: key.name,
        scheme,
        publicKey: key.publicKey,
        secretKey: key.secretKey,
        proof,
        proofEncoded: encodeSignatureRaw(scheme, proof),
      };
    })
  );
};

export const toKeyringParameterEntry = (
  entry: ProvenKeyringMaterialEntry
): KeyringParameterEntry => ({
  name: entry.name,
  publicKey: entry.publicKey,
  proof: entry.proofEncoded,
});

export type BuiltInitialKeyring = {
  address: string;
  salt: Bytes;
  entries: ProvenKeyringMaterialEntry[];
  micheline: ReturnType<typeof initialKeyringMicheline>;
  setKeysMicheline: ReturnType<typeof keyringSetKeysMicheline>;
};

/**
 * Derives a counterfactual `tza` address from the keyring keys and salt, then
 * proves every key against that address for an `Init_account` operation or a
 * `%set_keys` call.
 */
export const buildInitialKeyring = async ({
  chainId,
  salt,
  keys,
}: {
  chainId: string;
  salt: Bytes;
  keys: KeyringSecretEntry[];
}): Promise<BuiltInitialKeyring> => {
  validateKeyMaterials(keys, true);
  const address = deriveTzaAddress(
    keys.map(({ name, publicKey }) => ({ name, publicKey })),
    salt
  );
  const entries = await proveKeyringEntries({
    chainId,
    source: address,
    keys,
    requireCompleteKeyring: true,
  });
  return {
    address,
    salt,
    entries,
    micheline: initialKeyringMicheline(entries),
    setKeysMicheline: keyringSetKeysMicheline(entries.map(toKeyringParameterEntry)),
  };
};

export const buildSetKeysParameter = async ({
  chainId,
  source,
  keys,
}: {
  chainId: string;
  source: string;
  keys: KeyringSecretEntry[];
}) => {
  validateKeyMaterials(keys, true);
  const entries = await proveKeyringEntries({
    chainId,
    source,
    keys,
    requireCompleteKeyring: true,
  });
  return {
    entries,
    parameterMicheline: keyringSetKeysMicheline(
      entries.map(toKeyringParameterEntry)
    ),
  };
};

export const buildAddKeyParameter = async ({
  chainId,
  source,
  key,
}: {
  chainId: string;
  source: string;
  key: KeyringSecretEntry;
}) => {
  const entries = await proveKeyringEntries({
    chainId,
    source,
    keys: [key],
    requireCompleteKeyring: false,
  });
  const entry = entries[0];
  return {
    entry,
    parameterMicheline: keyringParameterEntryMicheline(
      toKeyringParameterEntry(entry)
    ),
  };
};
