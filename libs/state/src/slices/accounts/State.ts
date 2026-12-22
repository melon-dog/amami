import {
  type ImplicitAccount,
  type MnemonicAccount,
  type PendingTzaInit,
} from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { type Keyring } from "@amami/pq-crypto";
import { type NetworkName, type RawPkh } from "@amami/tezos";

export type ScopedKeyring = {
  keyring: Keyring;
  /** Verified against the chain authenticator hash. Absent for unverified local caches. */
  authenticatorHash?: string;
  syncedAt?: number;
  chainId?: string;
};

export type PendingKeyringSecret = {
  encryptedSecretKey: EncryptedData;
  publicKey: string;
  /** Secret creation timestamp for stale pending-secret cleanup. */
  stagedAt?: number;
};

/** Encrypted counterfactual `tza` material persisted before funding/initialization. */
export type PreparedTzaAccount = {
  account: ImplicitAccount;
  encryptedSecretKey: EncryptedData;
  encryptedKeyringSecretKeys: Record<string, EncryptedData>;
};

/** A seed-derived pending `tza` account resolved for the current network. */
export type PendingTzaAccount = {
  account: MnemonicAccount & { pendingInit: PendingTzaInit };
  /** Key material needed to initialize it. Absent if the stored secrets are missing. */
  prepared?: PreparedTzaAccount;
};

export type AccountsState = {
  items: ImplicitAccount[];
  hiddenAccounts: RawPkh[];
  //TODO: Rename to encryptedMnemonics
  seedPhrases: Record<string, EncryptedData | undefined>;
  secretKeys: Record<RawPkh, EncryptedData | undefined>;
  /** Keyring metadata scoped per network and account. */
  keyrings: Record<NetworkName, Record<RawPkh, ScopedKeyring | undefined> | undefined>;
  /**
   * Encrypted keyring key material (mdsk / SLsk) per network, account and key
   * name. Present for Vienna stateful accounts that manage keys in the wallet.
   */
  keyringSecretKeys: Record<
    NetworkName,
    Record<RawPkh, Record<string, EncryptedData | undefined> | undefined> | undefined
  >;
  /**
   * Newly generated secrets staged before injecting a keyring mutation. The
   * sync promotes them when the matching public key appears on-chain.
   */
  pendingKeyringSecrets: Record<
    NetworkName,
    Record<RawPkh, Record<string, PendingKeyringSecret | undefined> | undefined> | undefined
  >;
  current?: RawPkh;
  password?: string;
};
