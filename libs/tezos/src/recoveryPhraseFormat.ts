import { PrefixV2, b58Encode } from "@taquito/utils";
import { mnemonicToEntropy, validateMnemonic, wordlists } from "bip39";

const MNEMONIC_LENGTH = 24;
const CHECKSUM_BLOCK_SIZE = 256;
const CHECKSUM_SHIFT = 128;

export type RecoveryPhraseFormat = "shifted-checksum";

export type DetectedRecoveryPhrase = {
  format: RecoveryPhraseFormat;
  secretKey: string;
};

type RecoveryPhraseDetector = (mnemonic: string) => DetectedRecoveryPhrase | null;

const wordIndexes = new Map(wordlists.english.map((word, index) => [word, index]));

/**
 * Kukai social wallets encode their secp256k1 private key as a 24-word BIP-39 mnemonic and then
 * shift the last word to break the checksum. This prevents other wallets from importing the
 * phrase as a regular seed phrase and deriving a different account.
 *
 * The shift is an involution: applying it again restores the original mnemonic, whose entropy is
 * the private key.
 */
const detectShiftedChecksumPhrase: RecoveryPhraseDetector = mnemonic => {
  const words = mnemonic.trim().toLowerCase().split(/\s+/);
  if (words.length !== MNEMONIC_LENGTH) {
    return null;
  }

  if (validateMnemonic(words.join(" "))) {
    return null;
  }

  const lastWordIndex = wordIndexes.get(words[MNEMONIC_LENGTH - 1]);
  if (lastWordIndex === undefined) {
    return null;
  }

  const blockStart = lastWordIndex - (lastWordIndex % CHECKSUM_BLOCK_SIZE);
  const checksumByte = lastWordIndex % CHECKSUM_BLOCK_SIZE;
  const unshiftedIndex = blockStart + ((checksumByte + CHECKSUM_SHIFT) % CHECKSUM_BLOCK_SIZE);
  const unshiftedMnemonic = [
    ...words.slice(0, MNEMONIC_LENGTH - 1),
    wordlists.english[unshiftedIndex],
  ].join(" ");

  if (!validateMnemonic(unshiftedMnemonic)) {
    return null;
  }

  return {
    format: "shifted-checksum",
    secretKey: b58Encode(mnemonicToEntropy(unshiftedMnemonic), PrefixV2.Secp256k1SecretKey),
  };
};

const detectors: RecoveryPhraseDetector[] = [detectShiftedChecksumPhrase];

/**
 * Detects recovery phrases that use a non-standard format. Detectors run in order and the first
 * match wins, so new wallet compatibility formats only need to be appended to {@link detectors}.
 */
export const detectRecoveryPhraseFormat = (mnemonic: string): DetectedRecoveryPhrase | null => {
  for (const detect of detectors) {
    const detected = detect(mnemonic);
    if (detected) {
      return detected;
    }
  }
  return null;
};
