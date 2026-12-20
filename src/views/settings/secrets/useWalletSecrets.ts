import { type EncryptedData } from "@amami/crypto";
import { useAppSelector } from "@amami/state";
import { useMemo } from "react";

export type WalletSecretGroup =
  | "Seed phrases"
  | "Secret keys"
  | "Keyring keys"
  | "Pending";

export type WalletSecretEntry = {
  id: string;
  group: WalletSecretGroup;
  label: string;
  detail?: string;
  encrypted: EncryptedData;
};

/**
 * Flattens every encrypted secret persisted by the wallet. Values are never
 * decrypted here: the modal decrypts one entry at a time on demand.
 */
export const useWalletSecrets = (): WalletSecretEntry[] => {
  const accounts = useAppSelector(state => state.accounts);

  return useMemo(() => {
    const entries: WalletSecretEntry[] = [];
    const labelByPkh = new Map(
      accounts.items.map(account => [account.address.pkh, account.label])
    );

    for (const [fingerprint, encrypted] of Object.entries(
      accounts.seedPhrases
    )) {
      if (!encrypted) {
        continue;
      }
      const derived = accounts.items
        .filter(
          account =>
            account.type === "mnemonic" &&
            account.seedFingerPrint === fingerprint
        )
        .map(account => account.label);
      entries.push({
        id: `seed:${fingerprint}`,
        group: "Seed phrases",
        label: `Seed phrase ${fingerprint.slice(0, 8)}`,
        detail: derived.join(", ") || undefined,
        encrypted,
      });
    }

    for (const [pkh, encrypted] of Object.entries(accounts.secretKeys)) {
      if (!encrypted) {
        continue;
      }
      entries.push({
        id: `secret:${pkh}`,
        group: "Secret keys",
        label: labelByPkh.get(pkh) ?? "Secret key",
        detail: pkh,
        encrypted,
      });
    }

    for (const [networkName, byAccount] of Object.entries(
      accounts.keyringSecretKeys
    )) {
      for (const [pkh, byKeyName] of Object.entries(byAccount ?? {})) {
        for (const [keyName, encrypted] of Object.entries(byKeyName ?? {})) {
          if (!encrypted) {
            continue;
          }
          entries.push({
            id: `keyring:${networkName}:${pkh}:${keyName}`,
            group: "Keyring keys",
            label: `${labelByPkh.get(pkh) ?? pkh} · ${keyName}`,
            detail: networkName,
            encrypted,
          });
        }
      }
    }

    for (const [networkName, byAccount] of Object.entries(
      accounts.pendingKeyringSecrets
    )) {
      for (const [pkh, byKeyName] of Object.entries(byAccount ?? {})) {
        for (const [keyName, pending] of Object.entries(byKeyName ?? {})) {
          if (!pending) {
            continue;
          }
          entries.push({
            id: `pending:${networkName}:${pkh}:${keyName}`,
            group: "Pending",
            label: `${labelByPkh.get(pkh) ?? pkh} · ${keyName}`,
            detail: `${networkName} · waiting for inclusion`,
            encrypted: pending.encryptedSecretKey,
          });
        }
      }
    }

    for (const [networkName, draft] of Object.entries(accounts.tzaDrafts)) {
      if (!draft) {
        continue;
      }
      const label = draft.account.label;
      const pkh = draft.account.address.pkh;
      entries.push({
        id: `draft:${networkName}:${pkh}:default`,
        group: "Pending",
        label: `${label} · default`,
        detail: `${networkName} · tza draft`,
        encrypted: draft.encryptedSecretKey,
      });
      for (const [keyName, encrypted] of Object.entries(
        draft.encryptedKeyringSecretKeys
      )) {
        entries.push({
          id: `draft:${networkName}:${pkh}:${keyName}`,
          group: "Pending",
          label: `${label} · ${keyName}`,
          detail: `${networkName} · tza draft`,
          encrypted,
        });
      }
    }

    return entries;
  }, [accounts]);
};
