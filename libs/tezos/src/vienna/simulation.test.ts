import { bytesToHex, keyringAuthenticatorHash } from ".";

import { attachStatefulSimulation } from "./simulation";

const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const ED_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

const keyring = {
  keys: [
    { name: "default", scheme: "ed25519" as const, publicKey: ED_PUBLIC },
    { name: "rescue_key", scheme: "slh-dsa-sha2-128s" as const, publicKey: ED_PUBLIC },
  ],
};

describe("attachStatefulSimulation", () => {
  it("replaces the plain stub signature with a dummy named-key signature", async () => {
    const simulateOperation = vi.fn().mockResolvedValue({ contents: [] });
    const toolkit = { rpc: { simulateOperation } } as any;
    attachStatefulSimulation(toolkit, {
      accountPkh: ED_PKH,
      keyring,
      keyName: "default",
      scheme: "ed25519",
    });

    await toolkit.rpc.simulateOperation({
      operation: {
        branch: "BLock",
        contents: [{ source: ED_PKH }],
        signature: "edsigtkpiStub",
      },
      chain_id: "NetX",
    });

    const parameter = simulateOperation.mock.calls[0][0];
    expect(parameter.operation.signature).toEqual({
      authenticator_hash: bytesToHex(
        keyringAuthenticatorHash(keyring.keys)
      ),
      key_name: "default",
      signature: expect.stringMatching(/^edsig/),
    });
    expect(parameter.operation.contents).toEqual([{ source: ED_PKH }]);
  });

  it("leaves operations from other sources unchanged", async () => {
    const simulateOperation = vi.fn().mockResolvedValue({ contents: [] });
    const toolkit = { rpc: { simulateOperation } } as any;
    attachStatefulSimulation(toolkit, {
      accountPkh: ED_PKH,
      keyring,
      keyName: "default",
      scheme: "ed25519",
    });

    const original = {
      operation: {
        branch: "BLock",
        contents: [{ source: "tz1other" }],
        signature: "edsigtkpiStub",
      },
      chain_id: "NetX",
    };
    await toolkit.rpc.simulateOperation(original);
    expect(simulateOperation).toHaveBeenCalledWith(original, undefined);
  });
});
