import { type ImplicitAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { type RawPkh } from "@amami/tezos";

export type AccountsState = {
  items: ImplicitAccount[];
  hiddenAccounts: RawPkh[];
  //TODO: Rename to encryptedMnemonics
  seedPhrases: Record<string, EncryptedData | undefined>;
  secretKeys: Record<RawPkh, EncryptedData | undefined>;
  /**
   * Encrypted keyring key material (mdsk / SLsk) per account and key name.
   * Present for Vienna stateful accounts that manage keys in the wallet.
   */
  keyringSecretKeys: Record<RawPkh, Record<string, EncryptedData | undefined>>;
  current?: RawPkh;
  password?: string;
};
