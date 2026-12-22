import { type ImplicitAccount } from "@amami/core";
import { Field } from "@amami/components";

import { Select } from "../Select";

export type SignableKey = {
  name: string;
  scheme: string;
  publicKey: string;
};

/** Keys that can sign for the account: the keyring without the rescue key. */
export const signableKeysOf = (signer: ImplicitAccount): SignableKey[] => {
  const isStatefulSigning =
    !!signer.keyring &&
    (signer.type === "mnemonic" || signer.type === "secret_key");

  return isStatefulSigning && signer.keyring
    ? signer.keyring.keys.filter(key => key.name !== "rescue_key")
    : [];
};

export const signingKeyLabel = (key: { name: string; scheme: string }) =>
  key.name === key.scheme ? key.name : `${key.name} (${key.scheme})`;

/**
 * Keyring signing key selector. It only renders when the account has more than
 * one signable key, normally inside the Advanced section of the sign page.
 */
export const SigningKeyField = ({
  signer,
  selectedKeyName,
  onSigningKeyChange,
}: {
  signer: ImplicitAccount;
  selectedKeyName?: string;
  onSigningKeyChange?: (keyName: string) => void;
}) => {
  const signableKeys = signableKeysOf(signer);
  const selectedKey =
    signableKeys.find(key => key.name === selectedKeyName) ??
    signableKeys.find(key => key.name === "default");

  if (!selectedKey || signableKeys.length < 2) {
    return null;
  }

  return (
    <Field.Root className="mbs-4" data-testid="vienna-key-field">
      <label
        className="mbe-3 block text-base font-semibold text-white"
        htmlFor="vienna-signing-key"
      >
        Signing key
      </label>
      <Select
        onChange={keyName => onSigningKeyChange?.(keyName)}
        options={signableKeys.map(key => ({
          label: signingKeyLabel(key),
          value: key.name,
        }))}
        selected={{
          label: signingKeyLabel(selectedKey),
          value: selectedKey.name,
        }}
        testId="vienna-key-select"
      />
    </Field.Root>
  );
};
