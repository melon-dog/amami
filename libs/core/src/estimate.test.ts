import {
  BLOCK_HASH_PREFIX,
  GHOSTNET,
  makeToolkit,
  mockBlsProof,
} from "@amami/tezos";
import { encodeBase58Check } from "@amami/utils";

import { makeAccountOperations } from "./AccountOperations";
import { estimate } from "./estimate";
import {
  mockBlsSecretKeyAccount,
  mockImplicitAccount,
  mockMultisigAccount,
  mockTezOperation,
} from "./testUtils";
import { executeParams } from "../../test-utils/src/executeParams";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  makeToolkit: vi.fn(),
}));

const revealEstimateResult = {
  burnFeeMutez: 0,
  consumedMilligas: 1,
  gasLimit: 2,
  minimalFeeMutez: 3,
  operationFeeMutez: 4,
  storageLimit: 5,
  suggestedFeeMutez: 6,
  totalCost: 7,
  usingBaseFeeMutez: 8,
};

const transactionEstimateResult = {
  burnFeeMutez: 0,
  consumedMilligas: 168681,
  gasLimit: 169,
  minimalFeeMutez: 269,
  operationFeeMutez: 168.9,
  storageLimit: 0,
  suggestedFeeMutez: 289,
  totalCost: 269,
  usingBaseFeeMutez: 269,
};

const ED_PUBLIC =
  "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const TZA_BRANCH = encodeBase58Check(
  BLOCK_HASH_PREFIX,
  new Uint8Array(32).fill(0x22)
);
const makeTzaRpc = () => ({
  getChainId: vi.fn().mockResolvedValue("NetX"),
  getBlockHeader: vi.fn().mockResolvedValue({ hash: TZA_BRANCH }),
  getContract: vi.fn().mockResolvedValue({ counter: "0" }),
  getManagerKey: vi.fn().mockResolvedValue(ED_PUBLIC),
  getConstants: vi.fn().mockResolvedValue({
    cost_per_byte: "250",
    origination_size: "257",
    hard_gas_limit_per_operation: "1040000",
    hard_gas_limit_per_block: "1040000",
    hard_storage_limit_per_operation: "60000",
  }),
  getMempoolFilter: vi.fn().mockResolvedValue({
    minimal_fees: "100",
    minimal_nanotez_per_gas_unit: ["100", "1"],
    minimal_nanotez_per_byte: ["1000", "1"],
  }),
  simulateOperation: vi.fn().mockImplementation(async (param: any) => ({
    contents: param.operation.contents.map(() => ({
      metadata: {
        operation_result: { status: "applied", consumed_milligas: "10000" },
      },
    })),
  })),
});

const accountOperations = makeAccountOperations(mockImplicitAccount(1), mockImplicitAccount(1), [
  mockTezOperation(0),
]);

describe("estimate", () => {
  describe("Error handling", () => {
    it("propagates the estimation error", async () => {
      vi.mocked(makeToolkit).mockImplementation(
        () =>
          ({
            rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
            estimate: {
              batch: vi.fn().mockRejectedValue(new Error("Batch estimation failed")),
            },
          }) as any
      );

      await expect(() => estimate(accountOperations, GHOSTNET)).rejects.toThrow(
        "Batch estimation failed"
      );
    });
  });

  it("returns estimated operations", async () => {
    const processedEstimateResult = {
      ...accountOperations,
      network: GHOSTNET,
      chainId: "NetX",
      estimates: [executeParams({ fee: 289, gasLimit: 169 })],
    };

    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
          estimate: {
            batch: vi.fn().mockResolvedValue([transactionEstimateResult]),
          },
        }) as any
    );

    const result = await estimate(accountOperations, GHOSTNET);

    expect(result).toEqual(processedEstimateResult);
  });

  it("can deal with the reveal estimation", async () => {
    const processedEstimateResult = {
      ...accountOperations,
      network: GHOSTNET,
      chainId: "NetX",
      estimates: [executeParams({ fee: 289, gasLimit: 169 })],
      revealEstimate: executeParams({ fee: 7, gasLimit: 2, storageLimit: 5 }),
    };

    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
          estimate: {
            batch: vi
              .fn()
              .mockResolvedValue([revealEstimateResult, transactionEstimateResult]),
          },
        }) as any
    );

    const result = await estimate(accountOperations, GHOSTNET);

    expect(result).toEqual(processedEstimateResult);
  });

  it("aligns the reveal estimation for multisig proposals with multiple operations", async () => {
    const multisigOperations = makeAccountOperations(
      mockMultisigAccount(0),
      mockImplicitAccount(0),
      [mockTezOperation(0), mockTezOperation(1)]
    );

    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
          estimate: {
            batch: vi
              .fn()
              .mockResolvedValue([revealEstimateResult, transactionEstimateResult]),
          },
        }) as any
    );

    const result = await estimate(multisigOperations, GHOSTNET);

    expect(result).toEqual({
      ...multisigOperations,
      network: GHOSTNET,
      chainId: "NetX",
      estimates: [executeParams({ fee: 289, gasLimit: 169 })],
      revealEstimate: executeParams({ fee: 7, gasLimit: 2, storageLimit: 5 }),
    });
  });

  it("passes the BLS proof of possession to the estimation signer", async () => {
    const blsAccount = mockBlsSecretKeyAccount();
    const blsOperations = makeAccountOperations(blsAccount, blsAccount, [mockTezOperation(0)]);
    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
          estimate: {
            batch: vi.fn().mockResolvedValue([transactionEstimateResult]),
          },
        }) as any
    );

    await estimate(blsOperations, GHOSTNET);

    expect(makeToolkit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "fake",
        signer: expect.objectContaining({
          pk: blsAccount.pk,
          address: blsAccount.address,
          proof: mockBlsProof,
        }),
      })
    );
  });
});

describe("estimate fee adjustment for post-quantum signatures", () => {
  const tz6 = encodeBase58Check(
    Uint8Array.of(0x06, 0xa1, 0xab),
    new Uint8Array(20).fill(1)
  );
  const slhAccount = {
    ...mockImplicitAccount(1),
    address: { type: "implicit" as const, pkh: tz6 },
  };
  const slhOperations = makeAccountOperations(slhAccount, slhAccount, [mockTezOperation(0)]);

  it("adds the SLH-DSA signature bytes missing from Taquito's opSize", async () => {
    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: {
            getChainId: vi.fn().mockResolvedValue("NetX"),
            getMempoolFilter: vi
              .fn()
              .mockResolvedValue({ minimal_nanotez_per_byte: ["1000", "1"] }),
          },
          estimate: {
            batch: vi.fn().mockResolvedValue([transactionEstimateResult]),
          },
        }) as any
    );

    const result = await estimate(slhOperations, GHOSTNET);

    expect(result.estimates).toEqual([executeParams({ fee: 289 + 7794, gasLimit: 169 })]);
  });

  it("simulates stateful tza accounts with their keyring default key scheme", async () => {
    const tza = encodeBase58Check(
      Uint8Array.of(0x06, 0xa1, 0xf1),
      new Uint8Array(20).fill(2)
    );
    const statefulAccount = {
      ...mockImplicitAccount(1),
      pk: ED_PUBLIC,
      address: { type: "implicit" as const, pkh: tza },
      keyring: {
        keys: [
          { name: "default", scheme: "slh-dsa-sha2-128s" as const, publicKey: ED_PUBLIC },
          { name: "rescue_key", scheme: "slh-dsa-sha2-128s" as const, publicKey: ED_PUBLIC },
        ],
      },
    };
    const statefulOperations = makeAccountOperations(
      statefulAccount,
      statefulAccount,
      [mockTezOperation(0)]
    );
    const rpc = makeTzaRpc();
    vi.mocked(makeToolkit).mockResolvedValue({
      rpc,
      estimate: { batch: vi.fn() },
    } as any);

    const result = await estimate(statefulOperations, GHOSTNET);

    expect(result.signingKey).toEqual({
      keyName: "default",
      scheme: "slh-dsa-sha2-128s",
    });
    expect(result.estimates).toEqual([
      expect.objectContaining({ gasLimit: 110, storageLimit: 0 }),
    ]);
    expect(rpc.simulateOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: expect.objectContaining({
          signature: expect.objectContaining({
            key_name: "default",
            signature: expect.stringMatching(/^SLsig/),
          }),
        }),
      })
    );
  });

  it("rejects tza accounts without keyring metadata", async () => {
    const tza = encodeBase58Check(
      Uint8Array.of(0x06, 0xa1, 0xf1),
      new Uint8Array(20).fill(3)
    );
    const account = {
      ...mockImplicitAccount(1),
      pk: ED_PUBLIC,
      address: { type: "implicit" as const, pkh: tza },
    };
    const operations = makeAccountOperations(account, account, [mockTezOperation(0)]);
    vi.mocked(makeToolkit).mockResolvedValue({
      rpc: makeTzaRpc(),
      estimate: { batch: vi.fn() },
    } as any);

    await expect(estimate(operations, GHOSTNET)).rejects.toThrow(
      "Missing keyring key for named-key simulation."
    );
  });

  it("re-estimates fees and simulation for the selected signing key", async () => {
    const edPublic = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
    const statefulAccount = {
      ...mockImplicitAccount(1),
      pk: edPublic,
      keyring: {
        keys: [
          { name: "default", scheme: "ed25519" as const, publicKey: edPublic },
          {
            name: "backup",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: edPublic,
          },
        ],
      },
    };
    const operations = makeAccountOperations(
      statefulAccount,
      statefulAccount,
      [mockTezOperation(0)]
    );
    const simulateOperation = vi.fn().mockResolvedValue({ contents: [] });
    const rpc = {
      getChainId: vi.fn().mockResolvedValue("NetX"),
      getMempoolFilter: vi
        .fn()
        .mockResolvedValue({ minimal_nanotez_per_byte: ["1000", "1"] }),
      simulateOperation,
    };
    const batch = vi.fn().mockImplementation(async () => {
      await rpc.simulateOperation({
        operation: {
          contents: [{ source: statefulAccount.address.pkh }],
          signature: "stub",
        },
      });
      return [transactionEstimateResult];
    });
    vi.mocked(makeToolkit).mockResolvedValue({
      rpc,
      estimate: { batch },
    } as any);

    const result = await estimate(operations, GHOSTNET, {
      signingKey: { keyName: "backup", scheme: "slh-dsa-sha2-128s" },
    });

    expect(simulateOperation.mock.calls[0][0].operation.signature).toEqual(
      expect.objectContaining({
        key_name: "backup",
        signature: expect.stringMatching(/^SLsig/),
      })
    );
    expect(result.signingKey).toEqual({
      keyName: "backup",
      scheme: "slh-dsa-sha2-128s",
    });
    expect(result.estimates).toEqual([
      executeParams({ fee: 289 + 7835, gasLimit: 169 }),
    ]);
  });

  it("uses a dummy named-key signature when simulating stateful upgraded accounts", async () => {
    const edPublic = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
    const statefulAccount = {
      ...mockImplicitAccount(1),
      keyring: {
        keys: [
          { name: "default", scheme: "ed25519" as const, publicKey: edPublic },
          { name: "rescue_key", scheme: "slh-dsa-sha2-128s" as const, publicKey: edPublic },
        ],
      },
    };
    const statefulOperations = makeAccountOperations(
      statefulAccount,
      statefulAccount,
      [mockTezOperation(0)]
    );
    const simulateOperation = vi.fn().mockResolvedValue({ contents: [] });
    const rpc = {
      getChainId: vi.fn().mockResolvedValue("NetX"),
      getMempoolFilter: vi.fn(),
      simulateOperation,
    };
    const batch = vi.fn().mockImplementation(async () => {
      await rpc.simulateOperation({
        operation: {
          contents: [{ source: statefulAccount.address.pkh }],
          signature: "stub",
        },
      });
      return [transactionEstimateResult];
    });
    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc,
          estimate: { batch },
        }) as any
    );

    await estimate(statefulOperations, GHOSTNET);

    const parameter = simulateOperation.mock.calls[0][0] as {
      operation: { signature: unknown };
    };
    expect(parameter.operation.signature).toEqual(
      expect.objectContaining({
        authenticator_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
        key_name: "default",
        signature: expect.stringMatching(/^edsig/),
      })
    );
  });

  it("uses Vienna estimates for legacy transfers to tza destinations", async () => {
    const tza = encodeBase58Check(
      Uint8Array.of(0x06, 0xa1, 0xf1),
      new Uint8Array(20).fill(7)
    );
    const account = { ...mockImplicitAccount(1), pk: ED_PUBLIC };
    const operations = makeAccountOperations(account, account, [
      {
        type: "tez",
        amount: "1",
        recipient: { type: "implicit", pkh: tza },
      },
    ]);
    const batch = vi.fn();
    const rpc = makeTzaRpc();
    vi.mocked(makeToolkit).mockResolvedValue({
      rpc,
      estimate: { batch },
    } as any);

    const result = await estimate(operations, GHOSTNET);

    expect(batch).not.toHaveBeenCalled();
    expect(result.estimates).toEqual([
      { fee: expect.any(Number), gasLimit: 110, storageLimit: 0 },
    ]);
    expect(rpc.simulateOperation).toHaveBeenCalled();
  });

  it("splits the signature fee delta across batch estimates", async () => {
    const batch = makeAccountOperations(slhAccount, slhAccount, [
      mockTezOperation(0),
      mockTezOperation(1),
    ]);
    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: {
            getChainId: vi.fn().mockResolvedValue("NetX"),
            getMempoolFilter: vi
              .fn()
              .mockResolvedValue({ minimal_nanotez_per_byte: ["1000", "1"] }),
          },
          estimate: {
            batch: vi
              .fn()
              .mockResolvedValue([transactionEstimateResult, transactionEstimateResult]),
          },
        }) as any
    );

    const result = await estimate(batch, GHOSTNET);

    expect(result.estimates).toEqual([
      executeParams({ fee: 289 + 3897, gasLimit: 169 }),
      executeParams({ fee: 289 + 3897, gasLimit: 169 }),
    ]);
  });
});
