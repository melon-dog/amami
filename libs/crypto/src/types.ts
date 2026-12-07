type Hex = string;

export type EncryptedData = {
  iv: Hex;
  salt: Hex;
  data: Hex;
};

export type AmamiV1Backup = {
  version: string;
  derivationPaths: string[];
  recoveryPhrases: EncryptedData[];
};
