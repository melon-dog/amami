import { type Keyring } from "@amami/pq-crypto";
import { encodeBase58Check } from "@amami/utils";
import {
  BLOCK_HASH_PREFIX,
  CHAIN_ID_PREFIX,
  GHOSTNET,
  type ViennaSigningContext,
  attachViennaSigningContext,
  bytesToHex,
  encodeSignatureRaw,
  encodeTransactionsUnsignedBytes,
  encodeTransactionsWithRevealUnsignedBytes,
  hexToBytes,
  keyringAuthenticatorHash,
  makeToolkit,
  mockImplicitAddress,
  signForAuthOperation,
} from "@amami/tezos";
import { type TezosToolkit } from "@taquito/taquito";

import { makeAccountOperations } from "./AccountOperations";
import { estimate } from "./estimate";
import { executeOperations } from "./execute";
import { DEFAULT_TZA_ESTIMATE, estimateTzaOperations } from "./viennaExecution";
import { mockImplicitAccount } from "./testUtils";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  makeToolkit: vi.fn(),
}));

const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const TZA = encodeBase58Check(
  Uint8Array.of(0x06, 0xa1, 0xf1),
  new Uint8Array(20).fill(0x11)
);
const BRANCH = encodeBase58Check(
  BLOCK_HASH_PREFIX,
  new Uint8Array(32).fill(0x22)
);
const CHAIN_ID = encodeBase58Check(CHAIN_ID_PREFIX, Uint8Array.of(1, 2, 3, 4));

const keyringWith = (
  defaultScheme: "ed25519" | "ml-dsa-44" | "slh-dsa-sha2-128s"
): Keyring => ({
  keys: [
    { name: "default", scheme: defaultScheme, publicKey: ED_PUBLIC },
    { name: "rescue_key", scheme: "slh-dsa-sha2-128s", publicKey: ED_PUBLIC },
  ],
});

const signingContext = (accountPkh: string): ViennaSigningContext => {
  const keyring = keyringWith("ed25519");
  return {
    accountPkh,
    accountPublicKey: ED_PUBLIC,
    keyring,
    keyName: "default",
    scheme: "ed25519",
    keyPublicKey: ED_PUBLIC,
    secretKey: ED_SECRET,
  };
};

describe("estimateTzaOperations", () => {
  it("returns base L1 estimates for a tza transfer without an indexer", async () => {
    const account = {
      ...mockImplicitAccount(0),
      address: { type: "implicit" as const, pkh: TZA },
      keyring: keyringWith("ed25519"),
    };
    const operations = makeAccountOperations(account, account, [
      {
        type: "tez",
        amount: "1234",
        recipient: mockImplicitAddress(2),
      },
    ]);
    const toolkit = {
      rpc: { getChainId: vi.fn(), getMempoolFilter: vi.fn() },
    } as unknown as TezosToolkit;

    const estimated = await estimateTzaOperations(
      operations as Parameters<typeof estimateTzaOperations>[0],
      GHOSTNET,
      toolkit,
      CHAIN_ID
    );

    expect(estimated.chainId).toBe(CHAIN_ID);
    expect(estimated.network).toBe(GHOSTNET);
    expect(estimated.estimates).toEqual([
      { ...DEFAULT_TZA_ESTIMATE, fee: DEFAULT_TZA_ESTIMATE.fee + 43 },
    ]);
    expect(toolkit.rpc.getMempoolFilter).toHaveBeenCalled();
  });

  it("adds a Reveal estimate for an unrevealed legacy source sending to tza", async () => {
    const account = mockImplicitAccount(0);
    const operations = makeAccountOperations(account, account, [
      { type: "tez", amount: "1234", recipient: { type: "implicit" as const, pkh: TZA } },
    ]);
    const toolkit = {
      rpc: {
        getManagerKey: vi.fn().mockResolvedValue(null),
        getMempoolFilter: vi.fn(),
      },
    } as unknown as TezosToolkit;

    const estimated = await estimateTzaOperations(
      operations as Parameters<typeof estimateTzaOperations>[0],
      GHOSTNET,
      toolkit,
      CHAIN_ID
    );

    expect(estimated.estimates).toEqual([DEFAULT_TZA_ESTIMATE]);
    expect(estimated.revealEstimate).toEqual({
      fee: 10000,
      gasLimit: 10000,
      storageLimit: 0,
    });
  });

  it("adds the SLH signature fee adjustment from mempool/filter", async () => {
    const account = {
      ...mockImplicitAccount(0),
      address: { type: "implicit" as const, pkh: TZA },
      keyring: keyringWith("slh-dsa-sha2-128s"),
    };
    const operations = makeAccountOperations(account, account, [
      { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
      { type: "tez", amount: "2", recipient: mockImplicitAddress(3) },
    ]);
    const toolkit = {
      rpc: {
        getMempoolFilter: vi
          .fn()
          .mockResolvedValue({ minimal_nanotez_per_byte: ["1000", "1"] }),
      },
    } as unknown as TezosToolkit;

    const estimated = await estimateTzaOperations(
      operations as Parameters<typeof estimateTzaOperations>[0],
      GHOSTNET,
      toolkit,
      CHAIN_ID
    );

    expect(estimated.estimates).toEqual([
      { ...DEFAULT_TZA_ESTIMATE, fee: DEFAULT_TZA_ESTIMATE.fee + 3918 },
      { ...DEFAULT_TZA_ESTIMATE, fee: DEFAULT_TZA_ESTIMATE.fee + 3918 },
    ]);
  });

  it("recalculates the tza fee for the selected named signing key", async () => {
    const account = {
      ...mockImplicitAccount(0),
      address: { type: "implicit" as const, pkh: TZA },
      keyring: {
        keys: [
          { name: "default", scheme: "ed25519" as const, publicKey: ED_PUBLIC },
          {
            name: "backup",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: ED_PUBLIC,
          },
        ],
      },
    };
    const operations = makeAccountOperations(account, account, [
      { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
    ]);
    const toolkit = {
      rpc: {
        getMempoolFilter: vi
          .fn()
          .mockResolvedValue({ minimal_nanotez_per_byte: ["1000", "1"] }),
      },
    } as unknown as TezosToolkit;

    const estimated = await estimateTzaOperations(
      operations as Parameters<typeof estimateTzaOperations>[0],
      GHOSTNET,
      toolkit,
      CHAIN_ID,
      { keyName: "backup", scheme: "slh-dsa-sha2-128s" }
    );

    expect(estimated.signingKey).toEqual({
      keyName: "backup",
      scheme: "slh-dsa-sha2-128s",
    });
    expect(estimated.estimates).toEqual([
      { ...DEFAULT_TZA_ESTIMATE, fee: DEFAULT_TZA_ESTIMATE.fee + 7835 },
    ]);
  });

  it("accounts for an ML-DSA-44 default signature in tza estimates", async () => {
    const account = {
      ...mockImplicitAccount(0),
      address: { type: "implicit" as const, pkh: TZA },
      keyring: keyringWith("ml-dsa-44"),
    };
    const operations = makeAccountOperations(account, account, [
      { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
    ]);
    const toolkit = {
      rpc: {
        getMempoolFilter: vi
          .fn()
          .mockResolvedValue({ minimal_nanotez_per_byte: ["1000", "1"] }),
      },
    } as unknown as TezosToolkit;

    const estimated = await estimateTzaOperations(
      operations as Parameters<typeof estimateTzaOperations>[0],
      GHOSTNET,
      toolkit,
      CHAIN_ID
    );

    expect(estimated.estimates).toEqual([
      { ...DEFAULT_TZA_ESTIMATE, fee: DEFAULT_TZA_ESTIMATE.fee + 2400 },
    ]);
  });
});

describe("executeViennaOperations", () => {
  it("forges, signs with For_auth and injects a tza transaction", async () => {
    const account = {
      ...mockImplicitAccount(0),
      address: { type: "implicit" as const, pkh: TZA },
      keyring: keyringWith("ed25519"),
    };
    const recipient = mockImplicitAddress(2);
    const operations = {
      ...makeAccountOperations(account, account, [
        { type: "tez", amount: "1234", recipient },
      ]),
      estimates: [{ ...DEFAULT_TZA_ESTIMATE }],
      network: GHOSTNET,
      chainId: CHAIN_ID,
    };
    const rpc = {
      getChainId: vi.fn().mockResolvedValue(CHAIN_ID),
      getBlockHeader: vi.fn().mockResolvedValue({ hash: BRANCH }),
      getContract: vi.fn().mockResolvedValue({ counter: "4" }),
      injectOperation: vi.fn().mockResolvedValue("ooTza"),
    };
    const toolkit = { rpc } as unknown as TezosToolkit;
    const signing = signingContext(TZA);
    attachViennaSigningContext(toolkit, signing);

    const result = await executeOperations(operations, toolkit);

    const unsignedBytes = encodeTransactionsUnsignedBytes({
      branch: BRANCH,
      contents: [
        {
          source: TZA,
          fee: DEFAULT_TZA_ESTIMATE.fee,
          counter: "5",
          gas_limit: DEFAULT_TZA_ESTIMATE.gasLimit,
          storage_limit: DEFAULT_TZA_ESTIMATE.storageLimit,
          amount: "1234",
          destination: recipient.pkh,
        },
      ],
    });
    const signed = await signForAuthOperation({
      unsignedBytes,
      chainId: CHAIN_ID,
      authenticatorHash: keyringAuthenticatorHash(
        signing.keyring.keys.map(({ name, publicKey }) => ({ name, publicKey }))
      ),
      keyName: "default",
      scheme: "ed25519",
      secretKey: ED_SECRET,
    });

    expect(rpc.injectOperation).toHaveBeenCalledWith(
      bytesToHex(signed.signedOperationBytes)
    );
    expect(result.opHash).toBe("ooTza");
    expect(result.getOriginatedContractAddresses()).toEqual([]);
  });

  it("preapplies and injects a stateful tz1-4 operation with a For_auth JSON signature", async () => {
    const account = {
      ...mockImplicitAccount(0),
      pk: ED_PUBLIC,
      keyring: keyringWith("ed25519"),
    };
    const operations = {
      ...makeAccountOperations(account, account, [
        {
          type: "tez",
          amount: "42",
          recipient: mockImplicitAddress(2),
        },
      ]),
      estimates: [{ fee: 100, gasLimit: 200, storageLimit: 300 }],
      network: GHOSTNET,
      chainId: CHAIN_ID,
    };
    const unsignedBytes = hexToBytes("01020304");
    const prepared = {
      opOb: {
        branch: BRANCH,
        protocol: "Proto",
        contents: [{ kind: "transaction" }],
      },
      counter: 1,
    };
    const workflow = {
      prepare: { batch: vi.fn().mockResolvedValue(prepared) },
      toSignable: vi
        .fn()
        .mockResolvedValue({ unsignedBytes: bytesToHex(unsignedBytes) }),
    };
    const rpc = {
      getChainId: vi.fn().mockResolvedValue(CHAIN_ID),
      preapplyOperations: vi.fn().mockResolvedValue([
        {
          contents: [
            {
              kind: "origination",
              metadata: {
                operation_result: {
                  status: "applied",
                  originated_contracts: ["KT1New"],
                },
              },
            },
          ],
        },
      ]),
      injectOperation: vi.fn().mockResolvedValue("ooClassic"),
    };
    const toolkit = {
      rpc,
      prepareFor: vi.fn().mockReturnValue(workflow),
    } as unknown as TezosToolkit;
    const signing = signingContext(account.address.pkh);
    attachViennaSigningContext(toolkit, signing);

    const result = await executeOperations(operations, toolkit);

    const authenticatorHash = keyringAuthenticatorHash(
      signing.keyring.keys.map(({ name, publicKey }) => ({ name, publicKey }))
    );
    const signed = await signForAuthOperation({
      unsignedBytes,
      chainId: CHAIN_ID,
      authenticatorHash,
      keyName: "default",
      scheme: "ed25519",
      secretKey: ED_SECRET,
    });
    expect(toolkit.prepareFor).toHaveBeenCalledWith({ pkh: account.address.pkh });
    expect(workflow.prepare.batch).toHaveBeenCalledWith([
      expect.objectContaining({ fee: 100 }),
    ]);
    expect(rpc.preapplyOperations).toHaveBeenCalledWith([
      {
        branch: BRANCH,
        protocol: "Proto",
        contents: prepared.opOb.contents,
        signature: {
          authenticator_hash: bytesToHex(authenticatorHash),
          key_name: "default",
          signature: encodeSignatureRaw("ed25519", signed.signature),
        },
      },
    ]);
    expect(rpc.injectOperation).toHaveBeenCalledWith(
      bytesToHex(signed.signedOperationBytes)
    );
    expect(result.opHash).toBe("ooClassic");
    expect(result.getOriginatedContractAddresses()).toEqual(["KT1New"]);
  });

  it("does not add a second For_auth fee when the estimate already used the selected key", async () => {
    const keyring: Keyring = {
      keys: [
        { name: "default", scheme: "ed25519", publicKey: ED_PUBLIC },
        { name: "backup", scheme: "ed25519", publicKey: ED_PUBLIC },
        { name: "rescue_key", scheme: "slh-dsa-sha2-128s", publicKey: ED_PUBLIC },
      ],
    };
    const account = {
      ...mockImplicitAccount(0),
      pk: ED_PUBLIC,
      keyring,
    };
    const operations = {
      ...makeAccountOperations(account, account, [
        { type: "tez", amount: "42", recipient: mockImplicitAddress(2) },
      ]),
      estimates: [{ fee: 100, gasLimit: 200, storageLimit: 300 }],
      signingKey: { keyName: "backup", scheme: "ed25519" as const },
      network: GHOSTNET,
      chainId: CHAIN_ID,
    };
    const prepared = {
      opOb: {
        branch: BRANCH,
        protocol: "Proto",
        contents: [{ kind: "transaction" }],
      },
      counter: 1,
    };
    const workflow = {
      prepare: { batch: vi.fn().mockResolvedValue(prepared) },
      toSignable: vi
        .fn()
        .mockResolvedValue({ unsignedBytes: bytesToHex(hexToBytes("01020304")) }),
    };
    const rpc = {
      getChainId: vi.fn().mockResolvedValue(CHAIN_ID),
      getMempoolFilter: vi.fn(),
      preapplyOperations: vi.fn().mockResolvedValue([]),
      injectOperation: vi.fn().mockResolvedValue("ooNamed"),
    };
    const toolkit = {
      rpc,
      prepareFor: vi.fn().mockReturnValue(workflow),
    } as unknown as TezosToolkit;
    attachViennaSigningContext(toolkit, {
      accountPkh: account.address.pkh,
      accountPublicKey: ED_PUBLIC,
      keyring,
      keyName: "backup",
      scheme: "ed25519",
      keyPublicKey: ED_PUBLIC,
      secretKey: ED_SECRET,
    });

    await executeOperations(operations, toolkit);

    expect(rpc.getMempoolFilter).not.toHaveBeenCalled();
    expect(workflow.prepare.batch).toHaveBeenCalledWith([
      expect.objectContaining({ fee: 100 }),
    ]);
    expect(rpc.preapplyOperations).toHaveBeenCalledWith([
      expect.objectContaining({
        signature: expect.objectContaining({ key_name: "backup" }),
      }),
    ]);
  });

  it("routes a legacy transfer to a tza destination through the Vienna encoder", async () => {
    const account = mockImplicitAccount(0);
    const operations = {
      ...makeAccountOperations(account, account, [
        { type: "tez", amount: "42", recipient: { type: "implicit" as const, pkh: TZA } },
      ]),
      estimates: [{ fee: 100, gasLimit: 200, storageLimit: 300 }],
      network: GHOSTNET,
      chainId: CHAIN_ID,
    };
    const sign = vi.fn().mockResolvedValue({ sbytes: "signedLegacyBytes" });
    const rpc = {
      getChainId: vi.fn().mockResolvedValue(CHAIN_ID),
      getBlockHeader: vi.fn().mockResolvedValue({ hash: BRANCH }),
      getContract: vi.fn().mockResolvedValue({ counter: "4" }),
      getManagerKey: vi.fn().mockResolvedValue(ED_PUBLIC),
      injectOperation: vi.fn().mockResolvedValue("ooTzaDest"),
    };
    const toolkit = {
      rpc,
      signer: { sign },
    } as unknown as TezosToolkit;

    const result = await executeOperations(operations, toolkit);

    const unsignedBytes = encodeTransactionsUnsignedBytes({
      branch: BRANCH,
      contents: [
        {
          source: account.address.pkh,
          fee: 100,
          counter: "5",
          gas_limit: 200,
          storage_limit: 300,
          amount: "42",
          destination: TZA,
        },
      ],
    });
    expect(sign).toHaveBeenCalledWith(bytesToHex(unsignedBytes), Uint8Array.of(0x03));
    expect(rpc.injectOperation).toHaveBeenCalledWith("signedLegacyBytes");
    expect(result.opHash).toBe("ooTzaDest");
  });

  it("batches a Reveal before a legacy transfer to tza for an unrevealed account", async () => {
    const account = { ...mockImplicitAccount(0), pk: ED_PUBLIC };
    const operations = {
      ...makeAccountOperations(account, account, [
        { type: "tez", amount: "42", recipient: { type: "implicit" as const, pkh: TZA } },
      ]),
      estimates: [{ fee: 100, gasLimit: 200, storageLimit: 300 }],
      network: GHOSTNET,
      chainId: CHAIN_ID,
    };
    const sign = vi.fn().mockResolvedValue({ sbytes: "signedRevealTza" });
    const rpc = {
      getChainId: vi.fn().mockResolvedValue(CHAIN_ID),
      getBlockHeader: vi.fn().mockResolvedValue({ hash: BRANCH }),
      getContract: vi.fn().mockResolvedValue({ counter: "4" }),
      getManagerKey: vi.fn().mockResolvedValue(null),
      injectOperation: vi.fn().mockResolvedValue("ooRevealTza"),
    };
    const toolkit = { rpc, signer: { sign } } as unknown as TezosToolkit;

    await executeOperations(operations, toolkit);

    const unsignedBytes = encodeTransactionsWithRevealUnsignedBytes({
      branch: BRANCH,
      reveal: {
        source: account.address.pkh,
        fee: "10000",
        counter: "5",
        gas_limit: "10000",
        storage_limit: "0",
        public_key: account.pk,
      },
      contents: [
        {
          source: account.address.pkh,
          fee: 100,
          counter: "6",
          gas_limit: 200,
          storage_limit: 300,
          amount: "42",
          destination: TZA,
        },
      ],
    });
    expect(sign).toHaveBeenCalledWith(bytesToHex(unsignedBytes), Uint8Array.of(0x03));
  });

  it("routes a stateful transfer to a tza destination through For_auth encoding", async () => {
    const account = {
      ...mockImplicitAccount(0),
      pk: ED_PUBLIC,
      keyring: keyringWith("ed25519"),
    };
    const operations = {
      ...makeAccountOperations(account, account, [
        { type: "tez", amount: "42", recipient: { type: "implicit" as const, pkh: TZA } },
      ]),
      estimates: [{ fee: 100, gasLimit: 200, storageLimit: 300 }],
      network: GHOSTNET,
      chainId: CHAIN_ID,
    };
    const rpc = {
      getChainId: vi.fn().mockResolvedValue(CHAIN_ID),
      getBlockHeader: vi.fn().mockResolvedValue({ hash: BRANCH }),
      getContract: vi.fn().mockResolvedValue({ counter: "4" }),
      injectOperation: vi.fn().mockResolvedValue("ooStatefulToTza"),
    };
    const toolkit = { rpc } as unknown as TezosToolkit;
    const signing = signingContext(account.address.pkh);
    attachViennaSigningContext(toolkit, signing);

    const result = await executeOperations(operations, toolkit);

    const unsignedBytes = encodeTransactionsUnsignedBytes({
      branch: BRANCH,
      contents: [
        {
          source: account.address.pkh,
          fee: 100,
          counter: "5",
          gas_limit: 200,
          storage_limit: 300,
          amount: "42",
          destination: TZA,
        },
      ],
    });
    const signed = await signForAuthOperation({
      unsignedBytes,
      chainId: CHAIN_ID,
      authenticatorHash: keyringAuthenticatorHash(
        signing.keyring.keys.map(({ name, publicKey }) => ({ name, publicKey }))
      ),
      keyName: "default",
      scheme: "ed25519",
      secretKey: ED_SECRET,
    });
    expect(rpc.injectOperation).toHaveBeenCalledWith(
      bytesToHex(signed.signedOperationBytes)
    );
    expect(result.opHash).toBe("ooStatefulToTza");
  });

  it("rejects unsupported tza operation kinds", async () => {
    const account = {
      ...mockImplicitAccount(0),
      address: { type: "implicit" as const, pkh: TZA },
      keyring: keyringWith("ed25519"),
    };
    const operations = {
      ...makeAccountOperations(account, account, [
        {
          type: "delegation",
          sender: account.address,
          recipient: mockImplicitAddress(1),
        },
      ]),
      estimates: [{ fee: 100, gasLimit: 200, storageLimit: 300 }],
      network: GHOSTNET,
      chainId: CHAIN_ID,
    };
    const toolkit = {
      rpc: {
        getChainId: vi.fn().mockResolvedValue(CHAIN_ID),
        getBlockHeader: vi.fn().mockResolvedValue({ hash: BRANCH }),
        getContract: vi.fn().mockResolvedValue({ counter: "0" }),
        injectOperation: vi.fn(),
      },
    } as unknown as TezosToolkit;
    attachViennaSigningContext(toolkit, signingContext(TZA));

    await expect(executeOperations(operations, toolkit)).rejects.toThrow(
      "delegation operations are not allowed for tza accounts."
    );
  });
});

describe("estimate() tza routing", () => {
  it("uses the tza estimator without calling Taquito batch estimation", async () => {
    const account = {
      ...mockImplicitAccount(0),
      address: { type: "implicit" as const, pkh: TZA },
      keyring: keyringWith("ed25519"),
    };
    const operations = makeAccountOperations(account, account, [
      { type: "tez", amount: "5", recipient: mockImplicitAddress(2) },
    ]);
    vi.mocked(makeToolkit).mockResolvedValue({
      rpc: { getChainId: vi.fn().mockResolvedValue(CHAIN_ID) },
      estimate: { batch: vi.fn() },
    } as any);

    const estimated = await estimate(operations, GHOSTNET);

    expect(estimated.chainId).toBe(CHAIN_ID);
    expect(estimated.estimates).toEqual([
      { ...DEFAULT_TZA_ESTIMATE, fee: DEFAULT_TZA_ESTIMATE.fee + 43 },
    ]);
  });
});
