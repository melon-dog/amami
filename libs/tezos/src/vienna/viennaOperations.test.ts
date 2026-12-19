import { LocalForger } from "@taquito/local-forging";
import { OpKind } from "@taquito/rpc";
import { Parser } from "@taquito/michel-codec";
import { deriveKeyFromMnemonic } from "@taquito/signer";

import {
  type KeyPair,
  encodePublicKey,
  getScheme,
} from "@amami/pq-crypto";
import { mnemonic1 } from "@amami/test-utils";

import { verifyBlsPossessionProof } from "../bls";
import {
  type ViennaKeyScheme,
  bytesToHex,
  decodeSignatureRaw,
  encodeScriptExprHash,
  encodeSignatureRaw,
  hexToBytes,
  publicKeyScheme,
} from "./codec";
import {
  buildForAuthSignedOperation,
  forAuthSignedSuffix,
  forAuthSigningBytes,
  operationHashFromSignedBytes,
  signForAuthOperation,
  verifyForAuthSignature,
} from "./forAuth";
import {
  buildInitAccountOperation,
  encodeInitAccountUnsignedBytes,
} from "./initAccount";
import {
  KEYRING_CODE_HASH_BYTES,
  deriveTzaAddress,
  encodeKeyringStorage,
  initialKeyringMicheline,
  keyringParameterEntryMicheline,
  keyringRemoveKeyParameterMicheline,
  keyringSetKeysMicheline,
} from "./keyring";
import {
  type KeyringSecretEntry,
  buildAddKeyParameter,
  buildInitialKeyring,
  buildSetKeysParameter,
  toKeyringParameterEntry,
} from "./keyringBuilder";
import { verifyKeyringProof } from "./keyringProof";
import {
  signBlsPossessionProof,
  signPlainOperation,
  verifyViennaSignature,
} from "./signing";
import {
  type OperationVector,
  keyForSigner,
  publicKeyByBytes,
  vectors,
} from "./testVectors";
import {
  MAX_VIENNA_OPERATION_BYTES,
  assertViennaSignedOperationSize,
  assertViennaUnsignedOperationSize,
  encodeKeyringSelfCallUnsignedBytes,
  encodeTransactionUnsignedBytes,
  encodeTransactionsWithRevealUnsignedBytes,
} from "./transaction";
import {
  buildUpgradeOperation,
  encodeUpgradeAcknowledgmentBytes,
  encodeUpgradeUnsignedBytes,
  upgradeAcknowledgmentStatement,
  upgradeParameterMicheline,
  upgradeParameterString,
} from "./upgrade";
import {
  mockBlsProof,
  mockBlsPublicKey,
  mockBlsPublicKeyHash,
  mockBlsSecretKey,
} from "../testUtils";

type InitialKeyringEntry = {
  args: [{ string: string }, { args: [{ bytes: string }, { bytes: string }] }];
};

type ParameterPair = {
  args: [{ string: string }, { args: [{ string: string }, { string: string }] }];
};

const initialKeyringPublicKey = (content: Record<string, any>, keyName: string): string => {
  const entries = content.initial_keyring as InitialKeyringEntry[];
  const entry = entries.find(candidate => candidate.args[0].string === keyName);
  const pkBytes = entry?.args[1].args[0].bytes;
  const publicKey = pkBytes ? publicKeyByBytes().get(pkBytes) : undefined;
  if (!publicKey) {
    throw new Error(`Missing public key for initial keyring entry ${keyName}`);
  }
  return publicKey;
};

const publicKeyForOperationVector = (vector: OperationVector): string => {
  const content = vector.operation.contents[0];
  if (content.kind === "init_account") {
    return initialKeyringPublicKey(content, vector.operation.signature.key_name);
  }
  return keyForSigner(vector.signer).public_key;
};

const operationVectors = [
  ...vectors.named_key_signatures.map(vector => ({
    label: `named-key ${vector.signer}`,
    vector,
  })),
  ...vectors.init_account.map(vector => ({
    label: `Init_account ${vector.signer}`,
    vector,
  })),
  {
    label: "add_key",
    vector: vectors.keyring_changes.add_key as OperationVector,
  },
  {
    label: "set_keys",
    vector: vectors.keyring_changes.set_keys as OperationVector,
  },
];

const setKeysEntries = (
  vectors.keyring_changes.set_keys.parameter_micheline as unknown as ParameterPair[]
).map(entry => ({
  name: entry.args[0].string,
  publicKey: entry.args[1].args[0].string,
  proof: entry.args[1].args[1].string,
}));

const edKey = deriveKeyFromMnemonic({ mnemonic: mnemonic1, curve: "ed25519" });
const secpKey = deriveKeyFromMnemonic({ mnemonic: mnemonic1, curve: "secp256k1" });
const p256Key = deriveKeyFromMnemonic({ mnemonic: mnemonic1, curve: "p256" });

const mlKeyPair: KeyPair = getScheme("ml-dsa-44").keygen(new Uint8Array(32).fill(0x11));
const slhKeyPair: KeyPair = getScheme("slh-dsa-sha2-128s").keygen(
  new Uint8Array(32).fill(0x12)
);
const mlPublicKey = encodePublicKey("ml-dsa-44", mlKeyPair.publicKey);
const slhPublicKey = encodePublicKey("slh-dsa-sha2-128s", slhKeyPair.publicKey);

const testKeyringKeys: KeyringSecretEntry[] = [
  { name: "default", scheme: "ed25519", publicKey: edKey.publicKey, secretKey: edKey.secretKey },
  { name: "secp", scheme: "secp256k1", publicKey: secpKey.publicKey, secretKey: secpKey.secretKey },
  { name: "p256", scheme: "p256", publicKey: p256Key.publicKey, secretKey: p256Key.secretKey },
  { name: "bls", scheme: "bls", publicKey: mockBlsPublicKey, secretKey: mockBlsSecretKey },
  { name: "pq", scheme: "ml-dsa-44", publicKey: mlPublicKey, secretKey: mlKeyPair.secretKey },
  {
    name: "rescue_key",
    scheme: "slh-dsa-sha2-128s",
    publicKey: slhPublicKey,
    secretKey: slhKeyPair.secretKey,
  },
];

describe("Vienna named-key operation vectors", () => {
  it.each(operationVectors)("checks the $label signature envelope", ({ vector }) => {
    const scheme = vector.signer;
    const signatureObject = vector.operation.signature;
    const authenticatorHash = hexToBytes(signatureObject.authenticator_hash);
    const unsignedBytes = hexToBytes(vector.unsigned_bytes);
    const signature = decodeSignatureRaw(scheme, signatureObject.signature);
    const suffixParams = {
      chainId: vector.chain_id,
      authenticatorHash,
      keyName: signatureObject.key_name,
    };

    expect(bytesToHex(forAuthSignedSuffix(suffixParams))).toBe(vector.signed_suffix);
    expect(bytesToHex(forAuthSigningBytes(unsignedBytes, suffixParams))).toBe(
      vector.signed_bytes
    );
    expect(
      bytesToHex(
        buildForAuthSignedOperation({
          unsignedBytes,
          ...suffixParams,
          scheme,
          signature,
        })
      )
    ).toBe(vector.signed_operation_bytes);
    expect(operationHashFromSignedBytes(hexToBytes(vector.signed_operation_bytes))).toBe(
      vector.operation_hash
    );
    expect(
      verifyForAuthSignature({
        unsignedBytes,
        ...suffixParams,
        scheme,
        publicKey: publicKeyForOperationVector(vector),
        signature,
      })
    ).toBe(true);
  });

  it("encodes the signed transaction bodies of named-key vectors", () => {
    for (const vector of vectors.named_key_signatures) {
      const content = vector.operation.contents[0];
      const bytes = encodeTransactionUnsignedBytes({
        branch: vector.operation.branch,
        content: {
          source: content.source,
          fee: content.fee,
          counter: content.counter,
          gas_limit: content.gas_limit,
          storage_limit: content.storage_limit,
          amount: content.amount,
          destination: content.destination,
          ...(content.parameters ? { parameters: content.parameters } : {}),
        },
      });

      expect(bytesToHex(bytes)).toBe(vector.unsigned_bytes);
    }
  });
});

describe("Vienna Init_account vectors", () => {
  it.each(vectors.init_account)(
    "encodes the $signer Init_account operation",
    vector => {
      const content = vector.operation.contents[0];
      expect(content.authenticator_code_hash).toBe(
        encodeScriptExprHash(KEYRING_CODE_HASH_BYTES)
      );
      const unsigned = encodeInitAccountUnsignedBytes({
        branch: vector.operation.branch,
        content: {
          source: content.source,
          fee: content.fee,
          counter: content.counter,
          gas_limit: content.gas_limit,
          storage_limit: content.storage_limit,
          authenticator_code_hash: content.authenticator_code_hash,
          initial_keyring: content.initial_keyring,
          salt: hexToBytes(content.salt),
        },
      });
      expect(bytesToHex(unsigned)).toBe(vector.unsigned_bytes);
      expect(
        bytesToHex(
          encodeInitAccountUnsignedBytes({
            branch: vector.operation.branch,
            content: {
              source: content.source,
              fee: content.fee,
              counter: content.counter,
              gas_limit: content.gas_limit,
              storage_limit: content.storage_limit,
              initial_keyring: content.initial_keyring,
              salt: hexToBytes(content.salt),
            },
          })
        )
      ).toBe(vector.unsigned_bytes);

      const entries = (content.initial_keyring as InitialKeyringEntry[]).map(entry => {
        const name = entry.args[0].string;
        const [pkNode, proofNode] = entry.args[1].args;
        const publicKey = publicKeyByBytes().get(pkNode.bytes);
        if (!publicKey) {
          throw new Error(`Missing vector key for ${pkNode.bytes}`);
        }
        return { name, publicKey, proof: hexToBytes(proofNode.bytes) };
      });
      expect(initialKeyringMicheline(entries)).toEqual(content.initial_keyring);
    }
  );
});

describe("Vienna keyring changes", () => {
  const addKey = vectors.keyring_changes.add_key;
  const setKeys = vectors.keyring_changes.set_keys;

  it("encodes %add_key matching the official vector", () => {
    const content = addKey.operation.contents[0];

    expect(addKey.entrypoint).toBe(content.parameters.entrypoint);
    expect(
      keyringParameterEntryMicheline({
        name: "bls",
        publicKey: keyForSigner("bls").public_key,
        proof: addKey.bls_proof,
      })
    ).toEqual(addKey.parameter_micheline);
    expect(
      bytesToHex(
        encodeKeyringSelfCallUnsignedBytes({
          branch: addKey.operation.branch,
          source: content.source,
          fee: content.fee,
          counter: content.counter,
          gas_limit: content.gas_limit,
          storage_limit: content.storage_limit,
          entrypoint: addKey.entrypoint,
          parameter: addKey.parameter_micheline,
        })
      )
    ).toBe(addKey.unsigned_bytes);
  });

  it("encodes %set_keys and its new keyring storage matching the official vector", () => {
    const content = setKeys.operation.contents[0];

    expect(setKeys.entrypoint).toBe(content.parameters.entrypoint);
    expect(keyringSetKeysMicheline(setKeysEntries)).toEqual(setKeys.parameter_micheline);
    expect(
      bytesToHex(
        encodeKeyringSelfCallUnsignedBytes({
          branch: setKeys.operation.branch,
          source: content.source,
          fee: content.fee,
          counter: content.counter,
          gas_limit: content.gas_limit,
          storage_limit: content.storage_limit,
          entrypoint: setKeys.entrypoint,
          parameter: keyringSetKeysMicheline(setKeysEntries),
        })
      )
    ).toBe(setKeys.unsigned_bytes);

    const newKeyring = setKeys.new_keyring;
    if (!newKeyring) {
      throw new Error("Missing new_keyring vector");
    }
    const storage = encodeKeyringStorage(
      newKeyring.keys.map(({ name, public_key }) => ({ name, publicKey: public_key }))
    );
    expect(storage.micheline).toEqual(newKeyring.storage_micheline);
    expect(bytesToHex(storage.bytes)).toBe(newKeyring.storage_bytes);
    expect(bytesToHex(storage.authenticatorHash)).toBe(newKeyring.authenticator_hash);
  });

  it("builds the %remove_key parameter and self-call encoding", () => {
    const content = setKeys.operation.contents[0];
    const parameter = keyringRemoveKeyParameterMicheline("pq");
    expect(parameter).toEqual({ string: "pq" });

    const bytes = encodeKeyringSelfCallUnsignedBytes({
      branch: addKey.operation.branch,
      source: content.source,
      fee: "10000",
      counter: "5",
      gas_limit: "10000",
      storage_limit: "1000",
      entrypoint: "remove_key",
      parameter,
    });
    const hex = bytesToHex(bytes);
    expect(hex).toContain("ff0a72656d6f76655f6b6579");
  });
});

describe("Vienna upgrader", () => {
  const upgrade = vectors.upgrade;

  it("creates a BLS reveal proof of possession", async () => {
    const proof = await signBlsPossessionProof(
      mockBlsPublicKey,
      mockBlsSecretKey
    );

    expect(proof).toBe(mockBlsProof);
    expect(verifyBlsPossessionProof(mockBlsPublicKey, proof)).toBe(true);
  });

  it("encodes a BLS reveal proof matching Taquito local forging", async () => {
    const branch = vectors.keyring_changes.add_key.operation.branch;
    const reveal = {
      source: mockBlsPublicKeyHash,
      fee: "10000",
      counter: "3",
      gas_limit: "10000",
      storage_limit: "0",
      public_key: mockBlsPublicKey,
      proof: mockBlsProof,
    };
    const forged = await new LocalForger().forge({
      branch,
      contents: [
        { kind: OpKind.REVEAL, ...reveal },
        {
          kind: OpKind.TRANSACTION,
          source: mockBlsPublicKeyHash,
          fee: "100",
          counter: "4",
          gas_limit: "200",
          storage_limit: "300",
          amount: "42",
          destination: upgrade.account,
        },
      ],
    });
    const unsigned = encodeTransactionsWithRevealUnsignedBytes({
      branch,
      reveal: {
        ...reveal,
        fee: 10000,
        counter: 3,
        gas_limit: 10000,
        storage_limit: 0,
      },
      contents: [
        {
          source: mockBlsPublicKeyHash,
          fee: 100,
          counter: 4,
          gas_limit: 200,
          storage_limit: 300,
          amount: 42,
          destination: upgrade.account,
        },
      ],
    });

    expect(bytesToHex(unsigned)).toBe(forged);
  });

  it("requires a BLS proof only for BLS reveals", () => {
    const branch = vectors.keyring_changes.add_key.operation.branch;
    const reveal = {
      source: mockBlsPublicKeyHash,
      fee: "10000",
      counter: "3",
      gas_limit: "10000",
      storage_limit: "0",
      public_key: mockBlsPublicKey,
    };

    expect(() =>
      encodeTransactionsWithRevealUnsignedBytes({
        branch,
        reveal,
        contents: [],
      })
    ).toThrow("A BLS reveal requires a proof of possession.");
    expect(() =>
      encodeTransactionsWithRevealUnsignedBytes({
        branch,
        reveal: {
          ...reveal,
          public_key: edKey.publicKey,
          proof: mockBlsProof,
        },
        contents: [],
      })
    ).toThrow("Only BLS reveals can include a proof of possession.");
  });

  it("matches the official acknowledgment statement, bytes and parameter", () => {
    const params = {
      account: upgrade.account,
      chainId: upgrade.chain_id,
      rescuePublicKey: upgrade.rescue_public_key,
    };
    expect(upgradeAcknowledgmentStatement(params)).toBe(upgrade.acknowledgment_statement);
    const acknowledgmentBytes = encodeUpgradeAcknowledgmentBytes(params);
    expect(bytesToHex(acknowledgmentBytes)).toBe(upgrade.acknowledgment_bytes);
    expect(
      verifyViennaSignature(
        "ed25519",
        keyForSigner("ed25519").public_key,
        decodeSignatureRaw("ed25519", upgrade.acknowledgment_signature),
        acknowledgmentBytes
      )
    ).toBe(true);

    const parameterParams = {
      rescuePublicKey: upgrade.rescue_public_key,
      rescueProof: upgrade.rescue_proof,
      acknowledgmentSignature: upgrade.acknowledgment_signature,
    };
    expect(upgradeParameterString(parameterParams)).toBe(upgrade.parameter);
    expect(upgradeParameterMicheline(parameterParams)).toEqual(
      JSON.parse(JSON.stringify(new Parser().parseMichelineExpression(upgrade.parameter)))
    );
  });

  it("encodes the upgrade transaction matching Taquito local forging", async () => {
    const parameterParams = {
      rescuePublicKey: upgrade.rescue_public_key,
      rescueProof: upgrade.rescue_proof,
      acknowledgmentSignature: upgrade.acknowledgment_signature,
    };
    const operation = {
      branch: vectors.keyring_changes.add_key.operation.branch,
      account: upgrade.account,
      upgrader: upgrade.upgrader,
      fee: "10000",
      counter: "3",
      gas_limit: "10000",
      storage_limit: "1000",
    };
    const unsigned = encodeUpgradeUnsignedBytes({ ...operation, ...parameterParams });
    const forged = await new LocalForger().forge({
      branch: operation.branch,
      contents: [
        {
          kind: OpKind.TRANSACTION,
          source: operation.account,
          fee: operation.fee,
          counter: operation.counter,
          gas_limit: operation.gas_limit,
          storage_limit: operation.storage_limit,
          amount: "0",
          destination: operation.upgrader,
          parameters: {
            entrypoint: "upgrade",
            value: upgradeParameterMicheline(parameterParams),
          },
        },
      ],
    });
    expect(bytesToHex(unsigned)).toBe(forged);
  });

  it("builds a complete upgrade with a generated rescue key and acknowledgment", async () => {
    const operation = {
      chainId: upgrade.chain_id,
      account: edKey.publicKeyHash,
      upgrader: upgrade.upgrader,
      branch: vectors.keyring_changes.add_key.operation.branch,
      fee: "10000",
      counter: "3",
      gas_limit: "10000",
      storage_limit: "1000",
    };
    const built = await buildUpgradeOperation({
      ...operation,
      rescueKey: {
        publicKey: slhPublicKey,
        secretKey: slhKeyPair.secretKey,
      },
      acknowledgmentKey: {
        scheme: "ed25519",
        secretKey: edKey.secretKey,
      },
    });

    expect(built.rescueProof.startsWith("SLsig")).toBe(true);
    expect(
      verifyKeyringProof({
        scheme: "slh-dsa-sha2-128s",
        signature: built.rescueProofBytes,
        chainId: upgrade.chain_id,
        source: operation.account,
        publicKey: slhPublicKey,
      })
    ).toBe(true);
    const expectedAcknowledgmentBytes = encodeUpgradeAcknowledgmentBytes({
      account: operation.account,
      chainId: upgrade.chain_id,
      rescuePublicKey: slhPublicKey,
    });
    expect(bytesToHex(built.acknowledgmentBytes)).toBe(
      bytesToHex(expectedAcknowledgmentBytes)
    );
    expect(
      verifyViennaSignature(
        "ed25519",
        edKey.publicKey,
        built.acknowledgmentSignature,
        built.acknowledgmentBytes
      )
    ).toBe(true);

    const parameterParams = {
      rescuePublicKey: slhPublicKey,
      rescueProof: built.rescueProof,
      acknowledgmentSignature: built.acknowledgmentSignatureEncoded,
    };
    expect(built.parameterString).toBe(upgradeParameterString(parameterParams));
    expect(bytesToHex(built.unsignedBytes)).toBe(
      bytesToHex(
        encodeUpgradeUnsignedBytes({
          branch: operation.branch,
          account: operation.account,
          upgrader: operation.upgrader,
          fee: operation.fee,
          counter: operation.counter,
          gas_limit: operation.gas_limit,
          storage_limit: operation.storage_limit,
          ...parameterParams,
        })
      )
    );
  });
});

describe("Vienna keyring builders", () => {
  const chainId = vectors.constants.chain_id;
  const salt = hexToBytes("00112233");

  it("builds a signed Init_account and proves every scheme of the keyring", async () => {
    const branch = vectors.init_account[0].operation.branch;
    const built = await buildInitAccountOperation({
      branch,
      chainId,
      salt,
      keys: testKeyringKeys,
      fee: "10000",
      counter: "1",
      gas_limit: "10000",
      storage_limit: "1000",
      signer: {
        scheme: "ed25519",
        secretKey: edKey.secretKey,
        keyName: "default",
      },
    });

    expect(built.address.startsWith("tza")).toBe(true);
    expect(built.entries).toHaveLength(testKeyringKeys.length);
    for (const entry of built.entries) {
      const scheme = publicKeyScheme(entry.publicKey) as ViennaKeyScheme;
      expect(entry.proofEncoded).toBe(encodeSignatureRaw(scheme, entry.proof));
      expect(
        verifyKeyringProof({
          scheme,
          signature: entry.proof,
          chainId,
          source: built.address,
          publicKey: entry.publicKey,
        })
      ).toBe(true);
    }
    expect(built.micheline).toEqual(initialKeyringMicheline(built.entries));
    expect(built.setKeysMicheline).toEqual(
      keyringSetKeysMicheline(built.entries.map(toKeyringParameterEntry))
    );
    expect(built.authenticatorHash).toEqual(
      encodeKeyringStorage(
        testKeyringKeys.map(({ name, publicKey }) => ({ name, publicKey }))
      ).authenticatorHash
    );
    expect(built.signed).toBeDefined();
    expect(
      verifyForAuthSignature({
        unsignedBytes: built.unsignedBytes,
        chainId,
        authenticatorHash: built.authenticatorHash,
        keyName: "default",
        scheme: "ed25519",
        publicKey: edKey.publicKey,
        signature: built.signed!.signature,
      })
    ).toBe(true);
  });

  it("builds proven %set_keys and %add_key parameters bound to the source", async () => {
    const address = deriveTzaAddress(
      testKeyringKeys.map(({ name, publicKey }) => ({ name, publicKey })),
      salt
    );
    const setKeys = await buildSetKeysParameter({
      chainId,
      source: address,
      keys: testKeyringKeys,
    });
    expect(setKeys.entries).toHaveLength(testKeyringKeys.length);
    expect(setKeys.parameterMicheline).toEqual(
      keyringSetKeysMicheline(setKeys.entries.map(toKeyringParameterEntry))
    );
    for (const entry of setKeys.entries) {
      expect(
        verifyKeyringProof({
          scheme: entry.scheme,
          signature: entry.proof,
          chainId,
          source: address,
          publicKey: entry.publicKey,
        })
      ).toBe(true);
    }

    const added = await buildAddKeyParameter({
      chainId,
      source: address,
      key: {
        name: "added",
        scheme: "p256",
        publicKey: p256Key.publicKey,
        secretKey: p256Key.secretKey,
      },
    });
    expect(added.parameterMicheline).toEqual(
      keyringParameterEntryMicheline(toKeyringParameterEntry(added.entry))
    );
    expect(
      verifyKeyringProof({
        scheme: "p256",
        signature: added.entry.proof,
        chainId,
        source: address,
        publicKey: p256Key.publicKey,
      })
    ).toBe(true);
  });

  it("rejects an incomplete keyring without a rescue key", async () => {
    await expect(
      buildInitialKeyring({
        chainId,
        salt,
        keys: testKeyringKeys.filter(key => key.name !== "rescue_key"),
      })
    ).rejects.toThrow('A keyring must contain a key named "rescue_key".');
  });

  it("signs and verifies For_auth operations for every key scheme", async () => {
    const signers = [
      { scheme: "ed25519", publicKey: edKey.publicKey, secretKey: edKey.secretKey },
      { scheme: "secp256k1", publicKey: secpKey.publicKey, secretKey: secpKey.secretKey },
      { scheme: "p256", publicKey: p256Key.publicKey, secretKey: p256Key.secretKey },
      { scheme: "bls", publicKey: mockBlsPublicKey, secretKey: mockBlsSecretKey },
      { scheme: "ml-dsa-44", publicKey: mlPublicKey, secretKey: mlKeyPair.secretKey },
      {
        scheme: "slh-dsa-sha2-128s",
        publicKey: slhPublicKey,
        secretKey: slhKeyPair.secretKey,
      },
    ] as const;

    for (const { scheme, publicKey, secretKey } of signers) {
      const params = {
        unsignedBytes: hexToBytes("0102deadbeef"),
        chainId,
        authenticatorHash: new Uint8Array(32).fill(0x42),
        keyName: "default",
      };
      const signed = await signForAuthOperation({ ...params, scheme, secretKey });
      expect(
        verifyForAuthSignature({
          ...params,
          scheme,
          publicKey,
          signature: signed.signature,
        })
      ).toBe(true);
      expect(signed.signedOperationBytes).toEqual(
        buildForAuthSignedOperation({
          ...params,
          scheme,
          signature: signed.signature,
        })
      );
      expect(signed.operationHash).toBe(
        operationHashFromSignedBytes(signed.signedOperationBytes)
      );
    }
  });

  it("rejects operations that would exceed the 64 KiB V027 operation limit", async () => {
    expect(() =>
      assertViennaUnsignedOperationSize(
        new Uint8Array(MAX_VIENNA_OPERATION_BYTES),
        0
      )
    ).not.toThrow();
    expect(() =>
      assertViennaUnsignedOperationSize(
        new Uint8Array(MAX_VIENNA_OPERATION_BYTES + 1),
        0
      )
    ).toThrow("exceeding the V027 65536-byte limit");
    expect(() =>
      assertViennaSignedOperationSize(
        "00".repeat(MAX_VIENNA_OPERATION_BYTES + 1)
      )
    ).toThrow("exceeding the V027 65536-byte limit");

    await expect(
      signForAuthOperation({
        unsignedBytes: new Uint8Array(MAX_VIENNA_OPERATION_BYTES),
        chainId,
        authenticatorHash: new Uint8Array(32).fill(0x42),
        keyName: "default",
        scheme: "ed25519",
        secretKey: edKey.secretKey,
      })
    ).rejects.toThrow("exceeding the V027 65536-byte limit");
    await expect(
      signPlainOperation({
        unsignedBytes: new Uint8Array(MAX_VIENNA_OPERATION_BYTES),
        scheme: "ed25519",
        secretKey: edKey.secretKey,
      })
    ).rejects.toThrow("exceeding the V027 65536-byte limit");
  });
});
