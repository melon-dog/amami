import { MAINNET } from "@amami/tezos";
import { type TezosToolkit } from "@taquito/taquito";

import { makeAccountOperations } from "./AccountOperations";
import { executeOperations } from "./execute";
import { mockImplicitAccount, mockTezOperation } from "./testUtils";
import { executeParams } from "../../test-utils/src/executeParams";

const operations = {
  ...makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
    mockTezOperation(0),
  ]),
  estimates: [executeParams()],
  network: MAINNET,
  chainId: "NetX",
};

const makeToolkitStub = (chainId: string) => {
  const send = vi.fn().mockResolvedValue({ opHash: "opHash" });
  const batch = vi.fn().mockReturnValue({ send });
  const tezosToolkit = {
    rpc: { getChainId: vi.fn().mockResolvedValue(chainId) },
    wallet: { batch },
  } as unknown as TezosToolkit;

  return { tezosToolkit, batch, send };
};

describe("executeOperations", () => {
  it("does not submit when the active toolkit is connected to another chain", async () => {
    const { tezosToolkit, batch, send } = makeToolkitStub("NetDifferent");

    await expect(executeOperations(operations, tezosToolkit)).rejects.toThrow(
      "The network changed after this transaction was estimated."
    );

    expect(batch).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("submits when the active toolkit is connected to the estimated chain", async () => {
    const { tezosToolkit, batch, send } = makeToolkitStub(operations.chainId);

    await executeOperations(operations, tezosToolkit);

    expect(batch).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("fails closed when the estimate has no network context", async () => {
    const { tezosToolkit, batch, send } = makeToolkitStub(operations.chainId);
    const legacyOperations = { ...operations, network: undefined, chainId: undefined };

    await expect(executeOperations(legacyOperations, tezosToolkit)).rejects.toThrow(
      "Missing network details for this estimate."
    );

    expect(batch).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
