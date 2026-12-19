import {
  type Keyring,
  deriveRescueKey,
  encodePublicKey,
  encodeSecretKey,
} from "@amami/pq-crypto";
import { LocalForger } from "@taquito/local-forging";
import { OpKind } from "@taquito/rpc";
import { encodeBase58Check } from "@amami/utils";

import {
  BLOCK_HASH_PREFIX,
  CHAIN_ID_PREFIX,
  type ViennaKeyScheme,
  bytesToHex,
} from "./codec";
import {
  type KeyringSecretEntry,
  buildAddKeyParameter,
} from "./keyringBuilder";
import {
  VIENNA_ACCOUNT_OPERATION_LIMITS,
  VIENNA_REVEAL_OPERATION_LIMITS,
  type ViennaRpc,
  getViennaChainContext,
  submitInitAccountOperation,
  submitKeyringChangeOperation,
  submitUpgradeAccountOperation,
  waitForViennaOperation,
} from "./operations";
import { verifyBlsPossessionProof } from "../bls";
import { upgradeParameterMicheline } from "./upgrade";
import { signForAuthOperation } from "./forAuth";
import {
  deriveTzaAddress,
  keyringAuthenticatorHash,
  keyringRemoveKeyParameterMicheline,
} from "./keyring";
import { encodeKeyringSelfCallUnsignedBytes } from "./transaction";
import {
  mockBlsProof,
  mockBlsPublicKey,
  mockBlsPublicKeyHash,
  mockBlsSecretKey,
} from "../testUtils";

const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const ED_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";
const UPGRADER = "KT1UpgradeToStatefuLAccountNow2YZN5k";
const TZA_PKH = "tzaaDNZGhmLtn6L9vjPTWyLzQGTyLWrzxNik";
const BRANCH = encodeBase58Check(
  BLOCK_HASH_PREFIX,
  new Uint8Array(32).fill(0x33)
);
const CHAIN_ID = encodeBase58Check(
  CHAIN_ID_PREFIX,
  Uint8Array.of(9, 8, 7, 6)
);

const rescuePair = deriveRescueKey({ seed: new Uint8Array(32).fill(0x77) });
const rescuePublicKey = encodePublicKey("slh-dsa-sha2-128s", rescuePair.publicKey);
const rescueSecretKey = encodeSecretKey("slh-dsa-sha2-128s", {
  sk: rescuePair.secretKey,
  pk: rescuePair.publicKey,
});

const initialKeys: KeyringSecretEntry[] = [
  {
    name: "default",
    scheme: "ed25519",
    publicKey: ED_PUBLIC,
    secretKey: ED_SECRET,
  },
  {
    name: "rescue_key",
    scheme: "slh-dsa-sha2-128s",
    publicKey: rescuePublicKey,
    secretKey: rescueSecretKey,
  },
];

const currentKeyring: Keyring = {
  keys: initialKeys.map(({ name, scheme, publicKey }) => ({
    name,
    scheme,
    publicKey,
  })),
};

const makeRpc = (counter = "0", managerKey: string | null = ED_PUBLIC) => {
  const injectOperation = vi.fn().mockResolvedValue("ooInjected");
  const rpc = {
    getBlockHeader: vi.fn().mockResolvedValue({ hash: BRANCH }),
    getChainId: vi.fn().mockResolvedValue(CHAIN_ID),
    getContract: vi.fn().mockResolvedValue({ counter }),
    getManagerKey: vi.fn().mockResolvedValue(managerKey),
    getRpcUrl: vi.fn().mockReturnValue("https://rpc.example"),
    injectOperation,
  } as unknown as ViennaRpc;
  return { rpc, injectOperation };
};

const mockKeyringRpc = (keyring: Keyring = currentKeyring) => {
  vi.mocked(global.fetch).mockImplementation(async input => {
    const url = String(input);
    if (url.endsWith("/authenticator_keys")) {
      return {
        status: 200,
        ok: true,
        json: async () =>
          keyring.keys.map(({ name, publicKey }) => ({ name, key: publicKey })),
      } as Response;
    }
    if (url.endsWith("/authenticator_hash")) {
      return {
        status: 200,
        ok: true,
        json: async () =>
          bytesToHex(keyringAuthenticatorHash(keyring.keys)),
      } as Response;
    }
    if (url.endsWith("/rescue_key")) {
      return {
        status: 200,
        ok: true,
        json: async () =>
          keyring.keys.find(key => key.name === "rescue_key")?.publicKey ?? null,
      } as Response;
    }
    if (url.endsWith("/manager_key")) {
      return {
        status: 200,
        ok: true,
        json: async () =>
          keyring.keys.find(key => key.name === "default")?.publicKey ?? null,
      } as Response;
    }
    if (url.endsWith("/upgrader/contract_hash")) {
      return {
        status: 200,
        ok: true,
        json: async () => UPGRADER,
      } as Response;
    }
    throw new Error(`Unexpected fetch ${url}`);
  });
};

beforeEach(() => {
  vi.mocked(global.fetch).mockReset();
  mockKeyringRpc();
});

describe("Vienna operation submission helpers", () => {
  it("reads the next manager counter from the chain context", async () => {
    const { rpc } = makeRpc("7");
    await expect(getViennaChainContext(rpc, ED_PKH)).resolves.toEqual({
      branch: BRANCH,
      chainId: CHAIN_ID,
      counter: "8",
    });

    const fresh = {
      ...makeRpc().rpc,
      getContract: vi.fn().mockRejectedValue({ status: 404 }),
    } as unknown as ViennaRpc;
    await expect(getViennaChainContext(fresh, ED_PKH)).resolves.toEqual({
      branch: BRANCH,
      chainId: CHAIN_ID,
      counter: "1",
    });
  });

  it("reads tza counters directly from RPC when Taquito rejects the address", async () => {
    const rpc = {
      ...makeRpc().rpc,
      getContract: vi.fn().mockRejectedValue(new Error("Invalid address")),
      getRpcUrl: vi.fn().mockReturnValue("https://rpc.example/"),
    } as unknown as ViennaRpc;
    vi.mocked(global.fetch).mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ counter: "4" }),
    } as Response);

    await expect(getViennaChainContext(rpc, TZA_PKH)).resolves.toEqual({
      branch: BRANCH,
      chainId: CHAIN_ID,
      counter: "5",
    });
    expect(global.fetch).toHaveBeenCalledWith(
      `https://rpc.example/chains/main/blocks/head/context/contracts/${TZA_PKH}`
    );
  });

  it("does not hide RPC failures behind a fresh counter", async () => {
    const rpc = {
      ...makeRpc().rpc,
      getContract: vi.fn().mockRejectedValue({ status: 503 }),
    } as unknown as ViennaRpc;

    await expect(getViennaChainContext(rpc, ED_PKH)).rejects.toEqual({ status: 503 });
  });

  it("builds and submits keyring add_key and remove_key operations", async () => {
    const { rpc, injectOperation } = makeRpc("4");
    const addedKey: KeyringSecretEntry = {
      name: "added",
      scheme: "ed25519",
      publicKey: ED_PUBLIC,
      secretKey: ED_SECRET,
    };
    const limits = { ...VIENNA_ACCOUNT_OPERATION_LIMITS };

    const added = await submitKeyringChangeOperation({
      rpc,
      source: ED_PKH,
      keyring: currentKeyring,
      signer: {
        keyName: "default",
        scheme: "ed25519",
        secretKey: ED_SECRET,
      },
      change: { kind: "add_key", key: addedKey },
    });
    const parameter = (
      await buildAddKeyParameter({
        chainId: CHAIN_ID,
        source: ED_PKH,
        key: addedKey,
      })
    ).parameterMicheline;
    const unsigned = encodeKeyringSelfCallUnsignedBytes({
      branch: BRANCH,
      source: ED_PKH,
      fee: limits.fee,
      counter: "5",
      gas_limit: limits.gas_limit,
      storage_limit: limits.storage_limit,
      entrypoint: "add_key",
      parameter,
    });
    const expectedSignature = await signForAuthOperation({
      unsignedBytes: unsigned,
      chainId: CHAIN_ID,
      authenticatorHash: keyringAuthenticatorHash(
        currentKeyring.keys.map(({ name, publicKey }) => ({ name, publicKey }))
      ),
      keyName: "default",
      scheme: "ed25519",
      secretKey: ED_SECRET,
    });
    expect(injectOperation).toHaveBeenLastCalledWith(
      bytesToHex(expectedSignature.signedOperationBytes)
    );
    expect(added.opHash).toBe("ooInjected");

    await submitKeyringChangeOperation({
      rpc,
      source: ED_PKH,
      keyring: currentKeyring,
      signer: {
        keyName: "default",
        scheme: "ed25519",
        secretKey: ED_SECRET,
      },
      change: { kind: "remove_key", keyName: "added" },
    });
    const removedUnsigned = encodeKeyringSelfCallUnsignedBytes({
      branch: BRANCH,
      source: ED_PKH,
      fee: limits.fee,
      counter: "5",
      gas_limit: limits.gas_limit,
      storage_limit: limits.storage_limit,
      entrypoint: "remove_key",
      parameter: keyringRemoveKeyParameterMicheline("added"),
    });
    const removedSignature = await signForAuthOperation({
      unsignedBytes: removedUnsigned,
      chainId: CHAIN_ID,
      authenticatorHash: keyringAuthenticatorHash(
        currentKeyring.keys.map(({ name, publicKey }) => ({ name, publicKey }))
      ),
      keyName: "default",
      scheme: "ed25519",
      secretKey: ED_SECRET,
    });
    expect(injectOperation).toHaveBeenLastCalledWith(
      bytesToHex(removedSignature.signedOperationBytes)
    );
  });

  it("submits a signed Init_account operation", async () => {
    const salt = new Uint8Array(16).fill(0x44);
    const { rpc, injectOperation } = makeRpc("0");
    const result = await submitInitAccountOperation({
      rpc,
      keys: initialKeys,
      salt,
    });

    expect(result.address).toBe(
      deriveTzaAddress(
        initialKeys.map(({ name, publicKey }) => ({ name, publicKey })),
        salt
      )
    );
    expect(result.opHash).toBe("ooInjected");
    expect(injectOperation).toHaveBeenCalledWith(
      bytesToHex(result.signed.signedOperationBytes)
    );
    expect(result.unsignedBytes).toBeDefined();
  });

  it("submits a signed upgrade transaction", async () => {
    const { rpc, injectOperation } = makeRpc("2");
    const result = await submitUpgradeAccountOperation({
      rpc,
      account: ED_PKH,
      rescueKey: { publicKey: rescuePublicKey, secretKey: rescueSecretKey },
      acknowledgmentKey: {
        scheme: "ed25519" as ViennaKeyScheme,
        secretKey: ED_SECRET,
      },
    });

    expect(result.opHash).toBe("ooInjected");
    expect(injectOperation).toHaveBeenCalledWith(
      bytesToHex(result.signedOperationBytes)
    );
    expect(result.rescueProof).toMatch(/^SLsig/);
    expect(result.acknowledgmentSignatureEncoded).toMatch(/^edsig/);
    expect(result.signature).toHaveLength(64);
    expect(bytesToHex(result.signedOperationBytes).startsWith(bytesToHex(result.unsignedBytes))).toBe(
      true
    );
  });

  it("batches a Reveal before updating an unrevealed account", async () => {
    const { rpc, injectOperation } = makeRpc("2", null);
    const result = await submitUpgradeAccountOperation({
      rpc,
      account: ED_PKH,
      publicKey: ED_PUBLIC,
      rescueKey: { publicKey: rescuePublicKey, secretKey: rescueSecretKey },
      acknowledgmentKey: {
        scheme: "ed25519" as ViennaKeyScheme,
        secretKey: ED_SECRET,
      },
    });

    const forged = await new LocalForger().forge({
      branch: BRANCH,
      contents: [
        {
          kind: OpKind.REVEAL,
          source: ED_PKH,
          fee: VIENNA_REVEAL_OPERATION_LIMITS.fee,
          counter: "3",
          gas_limit: VIENNA_REVEAL_OPERATION_LIMITS.gas_limit,
          storage_limit: VIENNA_REVEAL_OPERATION_LIMITS.storage_limit,
          public_key: ED_PUBLIC,
        },
        {
          kind: OpKind.TRANSACTION,
          source: ED_PKH,
          fee: VIENNA_ACCOUNT_OPERATION_LIMITS.fee,
          counter: "4",
          gas_limit: VIENNA_ACCOUNT_OPERATION_LIMITS.gas_limit,
          storage_limit: VIENNA_ACCOUNT_OPERATION_LIMITS.storage_limit,
          amount: "0",
          destination: UPGRADER,
          parameters: {
            entrypoint: "upgrade",
            value: upgradeParameterMicheline({
              rescuePublicKey,
              rescueProof: result.rescueProof,
              acknowledgmentSignature: result.acknowledgmentSignatureEncoded,
            }),
          },
        },
      ],
    });
    expect(bytesToHex(result.unsignedBytes)).toBe(forged);
    expect(injectOperation).toHaveBeenCalledWith(
      bytesToHex(result.signedOperationBytes)
    );
  });

  it("adds the BLS proof of possession to a batched Reveal", async () => {
    const { rpc, injectOperation } = makeRpc("2", null);
    const result = await submitUpgradeAccountOperation({
      rpc,
      account: mockBlsPublicKeyHash,
      publicKey: mockBlsPublicKey,
      rescueKey: { publicKey: rescuePublicKey, secretKey: rescueSecretKey },
      acknowledgmentKey: {
        scheme: "bls",
        secretKey: mockBlsSecretKey,
      },
    });

    const parsed = await new LocalForger().parse(
      bytesToHex(result.unsignedBytes)
    );
    const reveal = parsed.contents[0];
    expect(reveal.kind).toBe(OpKind.REVEAL);
    if (reveal.kind !== OpKind.REVEAL) {
      throw new Error("Expected a Reveal operation.");
    }
    expect(reveal.proof).toBe(mockBlsProof);
    expect(verifyBlsPossessionProof(mockBlsPublicKey, reveal.proof!)).toBe(
      true
    );

    const forged = await new LocalForger().forge({
      branch: BRANCH,
      contents: [
        {
          kind: OpKind.REVEAL,
          source: mockBlsPublicKeyHash,
          fee: VIENNA_REVEAL_OPERATION_LIMITS.fee,
          counter: "3",
          gas_limit: VIENNA_REVEAL_OPERATION_LIMITS.gas_limit,
          storage_limit: VIENNA_REVEAL_OPERATION_LIMITS.storage_limit,
          public_key: mockBlsPublicKey,
          proof: mockBlsProof,
        },
        {
          kind: OpKind.TRANSACTION,
          source: mockBlsPublicKeyHash,
          fee: VIENNA_ACCOUNT_OPERATION_LIMITS.fee,
          counter: "4",
          gas_limit: VIENNA_ACCOUNT_OPERATION_LIMITS.gas_limit,
          storage_limit: VIENNA_ACCOUNT_OPERATION_LIMITS.storage_limit,
          amount: "0",
          destination: UPGRADER,
          parameters: {
            entrypoint: "upgrade",
            value: upgradeParameterMicheline({
              rescuePublicKey,
              rescueProof: result.rescueProof,
              acknowledgmentSignature: result.acknowledgmentSignatureEncoded,
            }),
          },
        },
      ],
    });
    expect(bytesToHex(result.unsignedBytes)).toBe(forged);
    expect(injectOperation).toHaveBeenCalledWith(
      bytesToHex(result.signedOperationBytes)
    );
  });

  it("rejects keyring changes when the local keyring diverges from chain state", async () => {
    const { rpc, injectOperation } = makeRpc("4");
    mockKeyringRpc({ keys: [{ name: "default", scheme: "ed25519", publicKey: ED_PUBLIC }] });

    await expect(
      submitKeyringChangeOperation({
        rpc,
        source: ED_PKH,
        keyring: currentKeyring,
        signer: {
          keyName: "default",
          scheme: "ed25519",
          secretKey: ED_SECRET,
        },
        change: { kind: "remove_key", keyName: "rescue_key" },
      })
    ).rejects.toThrow("does not match the on-chain keyring");
    expect(injectOperation).not.toHaveBeenCalled();
  });

  it("requires the public key to reveal an unrevealed account", async () => {
    const { rpc, injectOperation } = makeRpc("2", null);
    await expect(
      submitUpgradeAccountOperation({
        rpc,
        account: ED_PKH,
        rescueKey: { publicKey: rescuePublicKey, secretKey: rescueSecretKey },
        acknowledgmentKey: {
          scheme: "ed25519" as ViennaKeyScheme,
          secretKey: ED_SECRET,
        },
      })
    ).rejects.toThrow("public key is required");
    expect(injectOperation).not.toHaveBeenCalled();
  });
  it("waits for inclusion and surfaces failed operation results", async () => {
    const rpc = {
      ...makeRpc().rpc,
      getBlockHeader: vi.fn().mockResolvedValue({ hash: BRANCH, level: 10 }),
      getRpcUrl: vi.fn().mockReturnValue("https://rpc.example/"),
    } as unknown as ViennaRpc;
    const applied = {
      hash: "ooApplied",
      contents: [
        {
          kind: "transaction",
          metadata: { operation_result: { status: "applied" } },
        },
      ],
    };
    const failed = {
      hash: "ooFailed",
      contents: [
        {
          kind: "transaction",
          metadata: {
            operation_result: {
              status: "failed",
              errors: [{ id: "proto.alpha.invalid_operation" }],
            },
          },
        },
      ],
    };
    const respondWith = (operation: unknown) =>
      vi.mocked(global.fetch).mockImplementation(async input => {
        const level = Number(
          String(input).match(/blocks\/(\d+)\/operations/)?.[1]
        );
        return {
          status: 200,
          ok: true,
          json: async () => (level === 9 ? [[operation]] : []),
        } as Response;
      });

    respondWith(applied);
    await expect(
      waitForViennaOperation(rpc, "ooApplied", {
        timeoutMs: 500,
        pollIntervalMs: 5,
      })
    ).resolves.toBeUndefined();

    respondWith(failed);
    await expect(
      waitForViennaOperation(rpc, "ooFailed", {
        timeoutMs: 500,
        pollIntervalMs: 5,
      })
    ).rejects.toThrow("was included but failed");
  });

});
