import {
  type Bytes,
  type ViennaKeyScheme,
  concatBytesList,
  decodeChainId,
  encodeAccountHashBytes,
  encodePublicKeyBytes,
} from "./codec";
import {
  type SecretKeyInput,
  signViennaBytes,
  verifyViennaSignature,
} from "./signing";

export const KEYRING_PROOF_LABEL = new TextEncoder().encode("Tezos proof of possession");

export type KeyringProofMessageParams = {
  chainId: string;
  source: string;
  publicKey: string;
};

/**
 * Message a keyring key signs to prove possession:
 * `"Tezos proof of possession" || chain_id(4) || source_account_hash || public_key_bytes`.
 */
export const keyringProofMessage = ({
  chainId,
  source,
  publicKey,
}: KeyringProofMessageParams): Bytes =>
  concatBytesList([
    KEYRING_PROOF_LABEL,
    decodeChainId(chainId),
    encodeAccountHashBytes(source),
    encodePublicKeyBytes(publicKey),
  ]);

export type SignKeyringProofParams = KeyringProofMessageParams & {
  scheme: ViennaKeyScheme;
  secretKey: SecretKeyInput;
};

/** Signs a keyring proof with any Vienna key scheme (BLS uses the POP ciphersuite). */
export const signKeyringProof = async ({
  scheme,
  secretKey,
  chainId,
  source,
  publicKey,
}: SignKeyringProofParams): Promise<Bytes> =>
  signViennaBytes(
    scheme,
    secretKey,
    keyringProofMessage({ chainId, source, publicKey }),
    { blsPop: scheme === "bls" }
  );

export type VerifyKeyringProofParams = KeyringProofMessageParams & {
  scheme: ViennaKeyScheme;
  signature: Bytes;
};

export const verifyKeyringProof = ({
  scheme,
  signature,
  chainId,
  source,
  publicKey,
}: VerifyKeyringProofParams): boolean =>
  verifyViennaSignature(
    scheme,
    publicKey,
    signature,
    keyringProofMessage({ chainId, source, publicKey }),
    { blsPop: scheme === "bls" }
  );
