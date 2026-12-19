import { blake2b } from "@noble/hashes/blake2.js";
import { bls12_381 } from "@noble/curves/bls12-381.js";

import { encodePublicKey, getScheme } from "@amami/pq-crypto";

import {
  type ViennaKeyScheme,
  bytesToHex,
  concatBytesList,
  decodeAccountHashBytes,
  decodeSignatureRaw,
  encodeAccountHashBytes,
  encodePublicKeyBytes,
  encodeScriptExprHash,
  encodeSignatureRaw,
  hexToBytes,
  publicKeyScheme,
} from "./codec";
import {
  KEYRING_CODE_HASH_BYTES,
  deriveTzaAddress,
  encodeKeyringStorage,
  initialKeyringMicheline,
  keyringParameterEntryMicheline,
} from "./keyring";
import {
  keyringProofMessage,
  signKeyringProof,
  verifyKeyringProof,
} from "./keyringProof";
import { encodeDummySignature, verifyViennaSignature } from "./signing";
import { keyForSigner, keyringKeys, vectors } from "./testVectors";

type ParameterPair = {
  args: [{ string: string }, { args: [{ string: string }, { string: string }] }];
};

const setKeysParameterEntries = (
  vectors.keyring_changes.set_keys.parameter_micheline as unknown as ParameterPair[]
).map(entry => ({
  name: entry.args[0].string,
  publicKey: entry.args[1].args[0].string,
  proof: entry.args[1].args[1].string,
}));

describe("Vienna key codec and official signatures", () => {
  it.each(vectors.keys)("encodes public key bytes for $label", key => {
    expect(publicKeyScheme(key.public_key)).toBe(key.scheme);
    expect(bytesToHex(encodePublicKeyBytes(key.public_key))).toBe(key.public_key_bytes);
    if (key.public_key_hash) {
      expect(decodeAccountHashBytes(encodeAccountHashBytes(key.public_key_hash))).toBe(
        key.public_key_hash
      );
    }
  });

  it.each(vectors.signatures)("verifies the official $key signature vector", vector => {
    const key = keyForSigner(vector.key);
    const scheme = key.scheme;
    const message = hexToBytes(vector.message);
    const watermark = hexToBytes(vector.watermark);
    const signature = decodeSignatureRaw(scheme, vector.signature);

    expect(bytesToHex(signature)).toBe(vector.signature_bytes);
    expect(encodeSignatureRaw(scheme, signature)).toBe(vector.signature);
    expect(
      verifyViennaSignature(scheme, key.public_key, signature, message, { watermark })
    ).toBe(true);
    expect(
      verifyViennaSignature(scheme, key.public_key, signature, hexToBytes("00"), {
        watermark,
      })
    ).toBe(false);

    if (vector.signed_digest) {
      expect(
        bytesToHex(blake2b(concatBytesList([watermark, message]), { dkLen: 32 }))
      ).toBe(vector.signed_digest);
    }
    if (vector.signed_bytes) {
      expect(bytesToHex(concatBytesList([watermark, message]))).toBe(
        vector.signed_bytes
      );
    }
  });
});

describe("Vienna dummy signatures", () => {
  it("encodes a valid BLS placeholder signature", () => {
    const dummy = decodeSignatureRaw("bls", encodeDummySignature("bls"));

    expect(dummy).toHaveLength(96);
    expect(dummy).not.toEqual(new Uint8Array(96));
    expect(() =>
      bls12_381.longSignatures.Signature.fromBytes(dummy)
    ).not.toThrow();
  });

  it("encodes placeholder signatures for every scheme", () => {
    expect(decodeSignatureRaw("ml-dsa-44", encodeDummySignature("ml-dsa-44"))).toHaveLength(
      2420
    );
    expect(
      decodeSignatureRaw("slh-dsa-sha2-128s", encodeDummySignature("slh-dsa-sha2-128s"))
    ).toHaveLength(7856);
  });
});

describe("Vienna keyring storage and tza addresses", () => {
  it("encodes keyring storage, authenticator hash and keyring code hash", () => {
    const storage = encodeKeyringStorage(keyringKeys(vectors.keyring));

    expect(storage.micheline).toEqual(vectors.keyring.storage_micheline);
    expect(bytesToHex(storage.bytes)).toBe(vectors.keyring.storage_bytes);
    expect(bytesToHex(storage.authenticatorHash)).toBe(vectors.keyring.authenticator_hash);
    expect(bytesToHex(KEYRING_CODE_HASH_BYTES)).toBe(
      vectors.constants.keyring_code_hash_bytes
    );
    expect(encodeScriptExprHash(KEYRING_CODE_HASH_BYTES)).toBe(
      vectors.constants.keyring_code_hash
    );
  });

  it.each([0, 1, 2])("derives tza address vector %i", index => {
    const vector = vectors.tza_addresses[index];
    const keys = keyringKeys(vector.keyring);
    const salt = hexToBytes(vector.salt);
    const storage = encodeKeyringStorage(keys);

    expect(bytesToHex(storage.bytes)).toBe(vector.keyring.storage_bytes);
    expect(deriveTzaAddress(keys, salt)).toBe(vector.address);
    expect(bytesToHex(encodeAccountHashBytes(vector.address))).toBe(vector.address_bytes);
    expect(decodeAccountHashBytes(hexToBytes(vector.address_bytes))).toBe(vector.address);
    expect(`00${vector.address_bytes}`).toBe(vector.contract_bytes);
  });

  it("builds keyring change parameters and initial keyring expressions", () => {
    const blsKey = keyForSigner("bls");
    const addKey = vectors.keyring_changes.add_key;

    expect(
      keyringParameterEntryMicheline({
        name: "bls",
        publicKey: blsKey.public_key,
        proof: addKey.bls_proof,
      })
    ).toEqual(addKey.parameter_micheline);

    const initialKeyring = vectors.init_account[0].operation.contents[0]
      .initial_keyring as Array<{
      args: Array<{ string: string } | { args: Array<{ bytes: string }> }>;
    }>;
    const keyByBytes = new Map(
      vectors.keys.map(key => [key.public_key_bytes, key.public_key])
    );
    const entries = initialKeyring.map(entry => {
      const name = (entry.args[0] as { string: string }).string;
      const [pkNode, proofNode] = (entry.args[1] as { args: Array<{ bytes: string }> }).args;
      const publicKey = keyByBytes.get(pkNode.bytes);
      if (!publicKey) {
        throw new Error(`Missing vector key for ${pkNode.bytes}`);
      }
      return { name, publicKey, proof: hexToBytes(proofNode.bytes) };
    });

    expect(initialKeyringMicheline(entries)).toEqual(initialKeyring);
  });
});

describe("Vienna keyring proofs", () => {
  it("reconstructs and verifies the official rescue key proof", () => {
    const upgrade = vectors.upgrade;
    const rescueKey = keyForSigner("rescue-key");
    const message = keyringProofMessage({
      chainId: upgrade.chain_id,
      source: upgrade.account,
      publicKey: upgrade.rescue_public_key,
    });

    expect(upgrade.rescue_public_key).toBe(rescueKey.public_key);
    expect(bytesToHex(message)).toBe(upgrade.rescue_proof_message);
    expect(
      verifyKeyringProof({
        scheme: "slh-dsa-sha2-128s",
        signature: decodeSignatureRaw("slh-dsa-sha2-128s", upgrade.rescue_proof),
        chainId: upgrade.chain_id,
        source: upgrade.account,
        publicKey: upgrade.rescue_public_key,
      })
    ).toBe(true);
  });

  it("verifies the official BLS add_key proof", () => {
    const addKey = vectors.keyring_changes.add_key;
    const content = addKey.operation.contents[0];
    const signature = decodeSignatureRaw("bls", addKey.bls_proof);

    expect(bytesToHex(signature)).toBe(addKey.bls_proof_bytes);
    expect(
      verifyKeyringProof({
        scheme: "bls",
        signature,
        chainId: addKey.chain_id,
        source: content.source,
        publicKey: keyForSigner("bls").public_key,
      })
    ).toBe(true);
  });

  it("verifies every official set_keys proof", () => {
    const setKeys = vectors.keyring_changes.set_keys;
    const content = setKeys.operation.contents[0];

    expect(setKeysParameterEntries).toHaveLength(4);
    for (const entry of setKeysParameterEntries) {
      const scheme = publicKeyScheme(entry.publicKey) as ViennaKeyScheme;
      expect(
        verifyKeyringProof({
          scheme,
          signature: decodeSignatureRaw(scheme, entry.proof),
          chainId: setKeys.chain_id,
          source: content.source,
          publicKey: entry.publicKey,
        })
      ).toBe(true);
    }
  });

  it("signs and verifies a keyring proof with generated PQ keys", async () => {
    const mlKeyPair = getScheme("ml-dsa-44").keygen(new Uint8Array(32).fill(9));
    const publicKey = encodePublicKey("ml-dsa-44", mlKeyPair.publicKey);
    const params = {
      chainId: vectors.upgrade.chain_id,
      source: vectors.upgrade.account,
      publicKey,
      scheme: "ml-dsa-44" as const,
    };
    const signature = await signKeyringProof({
      ...params,
      secretKey: mlKeyPair.secretKey,
    });

    expect(verifyKeyringProof({ ...params, signature })).toBe(true);
  });
});
