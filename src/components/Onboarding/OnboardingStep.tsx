import { type SecretKeyAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { type ViennaGeneratedKey } from "@amami/state";
import { type SupportedCurve } from "@amami/tezos";

export type OnboardingStep =
  | EulaStep
  | ConnectOrCreateStep
  | NewAccountTypeStep
  | NoticeStep
  | ConnectOptionsStep
  | ShowSeedphraseStep
  | RestoreSeedphraseStep
  | RestoreSecretKeyStep
  | VerifySeedphraseStep
  | NameAccountStep
  | DeriveTzaAccountStep
  | DerivationPathStep
  | RestoreLedgerStep
  | RestoreBackupStep
  | MasterPasswordStep
  | ShowTz4BackupStep;

type EulaStep = { type: "eula" };
type ConnectOrCreateStep = { type: "connectOrCreate" };
/** Chooses the kind of account after its seed has been created. */
type NewAccountTypeStep = {
  type: "newAccountType";
  account: { mnemonic: string; label: string };
};
type NoticeStep = { type: "notice" };
type ConnectOptionsStep = { type: "connectOptions" };
export type ShowSeedphraseStep = {
  type: "showSeedphrase";
  account: {
    type: "mnemonic";
    mnemonic: string;
    /** The seed was just created (not restored): choose the account kind next. */
    isNewSeed?: boolean;
  };
};
type RestoreSeedphraseStep = { type: "restoreMnemonic" };
type RestoreSecretKeyStep = { type: "restoreSecretKey" };
export type VerifySeedphraseStep = {
  type: "verifySeedphrase";
  account: {
    type: "mnemonic";
    mnemonic: string;
    isNewSeed?: boolean;
  };
};
export type NameAccountStep = {
  type: "nameAccount";
  account:
  | { type: "mnemonic"; mnemonic: string; isNewSeed?: boolean }
  | { type: "ledger" }
  | { type: "secret_key"; secretKey: string }
  | { type: "generated_tz4" };
};
export type DeriveTzaAccountStep = {
  type: "deriveTzaAccount";
  account: { mnemonic: string; label: string };
};
export type DerivationPathStep = {
  type: "derivationPath";
  account:
  | { type: "mnemonic"; mnemonic: string; label: string; curve?: SupportedCurve }
  | { type: "ledger"; label: string; curve?: SupportedCurve };
};
export type RestoreLedgerStep = {
  type: "restoreLedger";
  account: {
    type: "ledger";
    label: string;
    curve: SupportedCurve;
    derivationPathTemplate?: string;
    derivationPath?: string;
  };
};
type RestoreBackupStep = {
  type: "restoreBackup";
};
export type MasterPasswordStep = {
  type: "masterPassword";
  account:
  | {
    type: "mnemonic";
    mnemonic: string;
    label: string;
    derivationPathTemplate: string;
    curve: SupportedCurve;
  }
  | {
    type: "generated_tza";
    mnemonic: string;
    label: string;
    keys: ViennaGeneratedKey[];
    /** Hex salt of the counterfactual address. */
    salt: string;
    accountIndex: number;
    derivationPath: string;
    derivationPathTemplate: string;
    seedFingerPrint: string;
  }
  | { type: "secret_key"; secretKey: string; label: string }
  | { type: "generated_tz4"; label: string };
};
export type ShowTz4BackupStep = {
  type: "showTz4Backup";
  secretKey: string;
  account: SecretKeyAccount;
  encryptedSecretKey: EncryptedData;
};
