import {
  MAINNET,
  bytesToHex,
  encodeBlsSignedOperation,
  encodeContractDestination,
  encodeManagerContentsUnsignedBytes,
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsAddressC,
  mockBlsProof,
  mockBlsProofB,
  mockBlsProofC,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
  mockBlsPublicKeyC,
  mockBlsSecretKey,
  signBlsMessage,
} from "@amami/tezos";
import { LocalForger } from "@taquito/local-forging";
import { OpKind, type OperationContents } from "@taquito/rpc";

import { executeParams } from "../../test-utils/src/executeParams";
import { makeAccountOperations } from "./AccountOperations";
import {
  type NativeMultisigPendingOperation,
  type NativeMultisigSigningRequest,
} from "./NativeMultisigTypes";
import {
  aggregateNativeMultisigProof,
  aggregateNativeMultisigSignature,
  createNativeMultisigProposal,
  decodeNativeMultisigSigningRequest,
  estimateNativeMultisig,
  injectNativeMultisigProposal,
} from "./nativeMultisig";
import {
  mockImplicitAccount,
  mockNativeMultisigAccount,
  mockTezOperation,
} from "./testUtils";

const rpc = vi.hoisted(() => ({
  getBlockHeader: vi.fn(),
  getChainId: vi.fn(),
  getConstants: vi.fn(),
  getContract: vi.fn(),
  getManagerKey: vi.fn(),
  getMempoolFilter: vi.fn(),
  injectOperation: vi.fn(),
  aggregateProofs: vi.fn(),
  aggregateSignatures: vi.fn(),
  simulateOperation: vi.fn(),
}));

vi.mock("@taquito/taquito", () => ({
  RpcReadAdapter: class {},
  TezosToolkit: class {
    rpc = rpc;
  },
}));

const BRANCH = "BLE5zd2FEN3BEtW6muJC66JMP6K1EvEVwZ45nG6Rz9zLdzGTGTF";
const TZA = "tzaaDNZGhmLtn6L9vjPTWyLzQGTyLWrzxNik";

const multisig = mockNativeMultisigAccount(0, { proof: mockBlsProof });
const nativeOperations = makeAccountOperations(multisig, undefined, [mockTezOperation(0)]);

const threeParticipantSigners = [
  { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof },
  { ...mockBlsAddressB(), publicKey: mockBlsPublicKeyB, proof: mockBlsProofB },
  { ...mockBlsAddressC(), publicKey: mockBlsPublicKeyC, proof: mockBlsProofC },
];
const threeParticipantMultisig = mockNativeMultisigAccount(0, {
  proof: mockBlsProof,
  threshold: 3,
  signers: threeParticipantSigners,
});

beforeEach(() => {
  vi.clearAllMocks();
  rpc.getBlockHeader.mockResolvedValue({ hash: BRANCH, protocol: "Proto" });
  rpc.getChainId.mockResolvedValue("NetX");
  rpc.getContract.mockResolvedValue({ counter: "4" });
  rpc.getManagerKey.mockResolvedValue(mockBlsPublicKey);
  rpc.getConstants.mockResolvedValue({
    cost_per_byte: 250,
    origination_size: 257,
    hard_gas_limit_per_operation: 1_040_000,
    hard_gas_limit_per_block: 2_080_000,
    hard_storage_limit_per_operation: 60_000,
    max_operations_time_to_live: 100,
    minimal_block_delay: 10,
  });
  rpc.getMempoolFilter.mockRejectedValue(new Error("no filter"));
  rpc.simulateOperation.mockImplementation(async ({ operation }: any) => ({
    contents: operation.contents.map(() => ({
      metadata: {
        operation_result: {
          status: "applied",
          consumed_milligas: "1000000",
          paid_storage_size_diff: "0",
        },
      },
    })),
  }));
});

describe("nativeMultisig", () => {
  describe("estimateNativeMultisig", () => {
    it("estimates through the Vienna simulation", async () => {
      const estimated = await estimateNativeMultisig(nativeOperations as any, MAINNET);

      expect(rpc.simulateOperation).toHaveBeenCalled();
      expect(estimated).toMatchObject({
        ...nativeOperations,
        network: MAINNET,
        chainId: "NetX",
      });
      expect(estimated.estimates).toHaveLength(1);
      expect(estimated.estimates[0]).toEqual(
        expect.objectContaining({
          fee: expect.any(Number),
          gasLimit: expect.any(Number),
          storageLimit: expect.any(Number),
        })
      );
      expect(estimated.revealEstimate).toBeUndefined();
    });

    it("extracts the automatic reveal estimate", async () => {
      rpc.getManagerKey.mockResolvedValue(null);

      const estimated = await estimateNativeMultisig(nativeOperations as any, MAINNET);

      expect(estimated.revealEstimate).toEqual({
        fee: expect.any(Number),
        gasLimit: expect.any(Number),
        storageLimit: expect.any(Number),
      });
      expect(estimated.estimates).toHaveLength(1);
    });
  });

  describe("createNativeMultisigProposal", () => {
    const tzaTezOperation = {
      type: "tez" as const,
      amount: "1000000",
      recipient: { type: "implicit" as const, pkh: TZA },
    };
    const tzaOperations = makeAccountOperations(multisig, undefined, [tzaTezOperation]);

    it("stores a signable local request", async () => {
      const estimated = {
        ...tzaOperations,
        estimates: [executeParams({ fee: 123, gasLimit: 456, storageLimit: 7 })],
        network: MAINNET,
        chainId: "NetX",
      };
      const proposal = await createNativeMultisigProposal(estimated as any, MAINNET);

      expect(proposal).toEqual(
        expect.objectContaining({
          multisigAddress: multisig.address.pkh,
          networkName: MAINNET.name,
          branch: BRANCH,
          counter: 5,
          protocol: "Proto",
          signatureShares: [],
          estimates: estimated.estimates,
          chainId: "NetX",
          wizardStage: "share-request",
        })
      );
      expect(proposal.id).toMatch(/^[0-9a-f]{12}$/);
      expect(proposal.expiresAt).toBeGreaterThan(proposal.createdAt);
      expect(proposal.watermarkedBytes).toBe(`03${proposal.unsignedBytes}`);
      // The tza destination keeps its 0xff account-hash tag.
      expect(proposal.unsignedBytes).toContain(
        bytesToHex(encodeContractDestination(TZA)).slice(2)
      );
    });

    it("fails when the node cannot provide expiry constants", async () => {
      rpc.getConstants.mockRejectedValue(new Error("RPC failed"));

      await expect(
        createNativeMultisigProposal(
          {
            ...nativeOperations,
            estimates: [executeParams({ fee: 123, gasLimit: 456, storageLimit: 7 })],
            network: MAINNET,
            chainId: "NetX",
          } as any,
          MAINNET
        )
      ).rejects.toThrow("Could not determine the signing request expiry from the node");
    });

    it("rejects non native multisig operations", async () => {
      const implicitOperations = makeAccountOperations(
        mockImplicitAccount(0),
        mockImplicitAccount(0),
        [mockTezOperation(0)]
      );

      await expect(
        createNativeMultisigProposal(
          { ...implicitOperations, estimates: [executeParams()] } as any,
          MAINNET
        )
      ).rejects.toThrow("Only native multisig operations can create a signing request");
    });
  });

  it("aggregates signature shares through the node", async () => {
    rpc.aggregateSignatures.mockResolvedValue(mockBlsProof);
    const proposal = {
      watermarkedBytes: "03aabbcc",
      signatureShares: [
        { participant: mockBlsAddress().pkh, signature: mockBlsProof },
      ],
    } as NativeMultisigPendingOperation;

    await expect(
      aggregateNativeMultisigSignature(
        { ...multisig, publicKey: mockBlsPublicKey },
        proposal,
        MAINNET
      )
    ).resolves.toEqual(mockBlsProof);
    expect(rpc.aggregateSignatures).toHaveBeenCalledWith({
      public_key: mockBlsPublicKey,
      message: "03aabbcc",
      signature_shares: [mockBlsProof],
    });
  });

  it("aggregates three signature shares for a three-participant multisig", async () => {
    const signatures = [mockBlsProof, mockBlsProofB, mockBlsProofC];
    rpc.aggregateSignatures.mockResolvedValue(signatures[0]);
    const proposal = {
      watermarkedBytes: "03aabbcc",
      signatureShares: threeParticipantSigners.map((signer, index) => ({
        participant: signer.pkh,
        signature: signatures[index],
      })),
    } as NativeMultisigPendingOperation;

    await expect(
      aggregateNativeMultisigSignature(threeParticipantMultisig, proposal, MAINNET)
    ).resolves.toEqual(signatures[0]);
    expect(rpc.aggregateSignatures).toHaveBeenCalledWith({
      public_key: mockBlsPublicKey,
      message: "03aabbcc",
      signature_shares: signatures,
    });
  });

  it("aggregates three proof fragments through the node", async () => {
    const proofs = [mockBlsProof, mockBlsProofB, mockBlsProofC];
    rpc.aggregateProofs.mockResolvedValue(proofs[0]);

    await expect(
      aggregateNativeMultisigProof(threeParticipantMultisig, proofs, MAINNET)
    ).resolves.toEqual(proofs[0]);
    expect(rpc.aggregateProofs).toHaveBeenCalledWith({
      public_key: mockBlsPublicKey,
      proofs,
    });
  });

  describe("decodeNativeMultisigSigningRequest", () => {
    const branch = "BLr3xAWdfd7BEnhUXU7vzcTBMy52upMWLiLDvwd8VdHyzKnmho4";
    const request: Omit<
      NativeMultisigSigningRequest,
      "unsignedBytes" | "watermarkedBytes"
    > = {
      type: "native-multisig-request",
      version: 1,
      requestId: "request-1",
      multisigAddress: multisig.address.pkh,
      multisigPublicKey: multisig.publicKey,
      participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
      operations: [],
      estimates: [],
      branch,
      counter: 1,
      protocol: "Proto",
      networkName: MAINNET.name,
      chainId: "NetX",
      createdAt: 1,
      expiresAt: 1893456000000,
    };
    const transaction: OperationContents = {
      kind: OpKind.TRANSACTION,
      source: multisig.address.pkh,
      fee: "1420",
      counter: "1",
      gas_limit: "1000",
      storage_limit: "0",
      amount: "10000",
      destination: mockBlsAddressB().pkh,
    };
    const forge = (contents: OperationContents[]) =>
      new LocalForger().forge({ branch, contents });
    const withBytes = (unsignedBytes: string) => ({
      ...request,
      unsignedBytes,
      watermarkedBytes: `03${unsignedBytes}`,
    });

    it("decodes and validates the real operation bytes", async () => {
      const unsignedBytes = await forge([transaction]);
      const decoded = await decodeNativeMultisigSigningRequest(
        withBytes(unsignedBytes)
      );

      expect(decoded).toEqual({
        ...withBytes(unsignedBytes),
        branch,
        contents: [transaction],
        totalFee: 1420,
      });
    });

    it("rejects malformed operation bytes", async () => {
      await expect(
        decodeNativeMultisigSigningRequest(withBytes("00"))
      ).rejects.toThrow("The signing request contains invalid operation bytes");
    });

    it("cannot import a request with a tza destination yet", async () => {
      // Known limitation, see decodeNativeMultisigSigningRequest: Taquito's
      // decoder does not know the tza account-hash tag (00 ff <hash20>).
      const unsignedBytes = bytesToHex(
        encodeManagerContentsUnsignedBytes({
          branch,
          contents: [
            {
              source: multisig.address.pkh,
              fee: 1420,
              counter: "1",
              gas_limit: 1000,
              storage_limit: 0,
              amount: "10000",
              destination: TZA,
            },
          ],
        })
      );

      await expect(
        decodeNativeMultisigSigningRequest(withBytes(unsignedBytes))
      ).rejects.toThrow("The signing request contains invalid operation bytes");
    });

    it("rejects operations from another account", async () => {
      const unsignedBytes = await forge([
        { ...transaction, source: mockBlsAddressB().pkh },
      ]);

      await expect(
        decodeNativeMultisigSigningRequest(withBytes(unsignedBytes))
      ).rejects.toThrow("The signing request contains an operation from another account");
    });

    it("rejects a reveal whose public key does not match the multisig account", async () => {
      const unsignedBytes = await forge([
        {
          kind: OpKind.REVEAL,
          source: multisig.address.pkh,
          fee: "1420",
          counter: "1",
          gas_limit: "1000",
          storage_limit: "0",
          public_key: mockBlsPublicKeyB,
        },
      ]);

      await expect(
        decodeNativeMultisigSigningRequest(withBytes(unsignedBytes))
      ).rejects.toThrow("The reveal public key does not match the multisig account");
    });

    it("rejects contract origination operations because their full script cannot be reviewed", async () => {
      const origination = {
        kind: OpKind.ORIGINATION,
        source: multisig.address.pkh,
        fee: "1420",
        counter: "1",
        gas_limit: "1000",
        storage_limit: "60000",
        balance: "0",
        script: {
          code: [
            { prim: "parameter", args: [{ prim: "unit" }] },
            { prim: "storage", args: [{ prim: "unit" }] },
            {
              prim: "code",
              args: [
                [
                  { prim: "CDR" },
                  { prim: "NIL", args: [{ prim: "operation" }] },
                  { prim: "PAIR" },
                ],
              ],
            },
          ],
          storage: { prim: "Unit" },
        },
      } as OperationContents;
      const unsignedBytes = await forge([origination]);

      await expect(
        decodeNativeMultisigSigningRequest(withBytes(unsignedBytes))
      ).rejects.toThrow(/origination/i);
    });
  });

  describe("injectNativeMultisigProposal", () => {
    it("validates and injects the signed operation", async () => {
      const watermarkedBytes = "03aabbcc";
      const signature = await signBlsMessage(mockBlsSecretKey, watermarkedBytes);
      rpc.injectOperation.mockResolvedValue("ooHash");
      const proposal = {
        unsignedBytes: "aabbcc",
        watermarkedBytes,
      } as NativeMultisigPendingOperation;
      const account = {
        ...multisig,
        address: mockBlsAddress(),
        publicKey: mockBlsPublicKey,
      };

      await expect(
        injectNativeMultisigProposal(account, proposal, signature, MAINNET)
      ).resolves.toEqual("ooHash");
      expect(rpc.injectOperation).toHaveBeenCalledWith(
        encodeBlsSignedOperation("aabbcc", signature)
      );
    });

    it("rejects an invalid aggregated signature", async () => {
      await expect(
        injectNativeMultisigProposal(
          multisig,
          {
            unsignedBytes: "aabbcc",
            watermarkedBytes: "03aabbcc",
          } as NativeMultisigPendingOperation,
          mockBlsProof,
          MAINNET
        )
      ).rejects.toThrow("The aggregated signature is not valid for this multisig account");
      expect(rpc.injectOperation).not.toHaveBeenCalled();
    });
  });
});
