import { type MichelsonValue } from "@taquito/local-forging";

import { type ViennaKeyScheme } from "./codec";
import { type KeyringKey } from "./keyring";
import vectorsJson from "./pqTestVectors.json";

export type VectorKey = {
  label: string;
  scheme: ViennaKeyScheme;
  public_key: string;
  public_key_bytes: string;
  public_key_hash?: string;
};

export type VectorKeyring = {
  keys: Array<{ name: string; public_key: string }>;
  storage_micheline: MichelsonValue[];
  storage_bytes: string;
  authenticator_hash: string;
};

export type OperationVector = {
  description: string;
  signer: ViennaKeyScheme;
  chain_id: string;
  operation: {
    branch: string;
    contents: Array<Record<string, any>>;
    signature: {
      authenticator_hash: string;
      key_name: string;
      signature: string;
    };
  };
  unsigned_bytes: string;
  signed_suffix: string;
  signed_bytes: string;
  signed_operation_bytes: string;
  watermark: string;
  operation_hash: string;
};

export type KeyringChangeVector = OperationVector & {
  entrypoint: string;
  parameter_micheline: MichelsonValue;
  parameter_michelson?: string;
  bls_proof: string;
  bls_proof_bytes: string;
  new_keyring?: VectorKeyring;
};

export type SignatureVector = {
  key: string;
  message: string;
  watermark: string;
  signed_digest?: string;
  signed_bytes?: string;
  octez_signs_deterministically: boolean;
  signature: string;
  signature_bytes: string;
};

export type TestVectors = {
  description: string;
  constants: {
    chain_id: string;
    keyring_code_hash: string;
    keyring_code_hash_bytes: string;
  };
  keys: VectorKey[];
  signatures: SignatureVector[];
  keyring: VectorKeyring;
  tza_addresses: Array<{
    keyring: VectorKeyring;
    salt: string;
    address: string;
    address_bytes: string;
    contract_bytes: string;
  }>;
  init_account: OperationVector[];
  keyring_changes: {
    add_key: KeyringChangeVector;
    set_keys: KeyringChangeVector;
  };
  named_key_signatures: OperationVector[];
  upgrade: {
    account: string;
    chain_id: string;
    upgrader: string;
    rescue_public_key: string;
    rescue_proof_message: string;
    rescue_proof: string;
    acknowledgment_statement: string;
    acknowledgment_bytes: string;
    acknowledgment_signature: string;
    parameter: string;
  };
};

export const vectors = vectorsJson as unknown as TestVectors;

export const keyringKeys = (keyring: VectorKeyring): KeyringKey[] =>
  keyring.keys.map(({ name, public_key }) => ({ name, publicKey: public_key }));

export const keyForSigner = (label: string): VectorKey => {
  const key = vectors.keys.find(candidate => candidate.label === label);
  if (!key) {
    throw new Error(`Missing vector key ${label}`);
  }
  return key;
};

export const publicKeyByBytes = (): Map<string, string> =>
  new Map(vectors.keys.map(key => [key.public_key_bytes, key.public_key]));
