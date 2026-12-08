import { type ImplicitAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { type RawPkh } from "@amami/tezos";

export type AccountsState = {
  items: ImplicitAccount[];
  hiddenAccounts: RawPkh[];
  //TODO: Rename to encryptedMnemonics
  seedPhrases: Record<string, EncryptedData | undefined>;
  secretKeys: Record<RawPkh, EncryptedData | undefined>;
  current?: RawPkh;
  defaultAccount?: ImplicitAccount;
  password?: string;
  alerts: {
    isSocialLoginWarningShown: boolean;
    isExtensionsWarningShown: boolean;
  };
};
