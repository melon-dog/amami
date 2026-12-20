import {
  getManagerKey,
  getRpcAccountStates,
  getRpcChainId,
  getRpcContractCounter,
  getRpcDelegates,
  getRpcKeyringState,
  getRpcUpgraderAddress,
  isAccountRevealedOnChain,
} from "./fetch";
import { MAINNET, VIENNANET } from "./Network";

const getManagerKeyMock = vi.hoisted(() => vi.fn());

vi.mock("@taquito/rpc", async () => ({
  ...(await vi.importActual("@taquito/rpc")),
  RpcClient: class {
    getManagerKey = getManagerKeyMock;
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(global.fetch).mockReset();
});

describe("isAccountRevealedOnChain", () => {
  it("returns true when the manager key is a string", async () => {
    getManagerKeyMock.mockResolvedValue("BLpk1publickey");
    await expect(isAccountRevealedOnChain("tz4abc", MAINNET)).resolves.toBe(true);
    expect(getManagerKeyMock).toHaveBeenCalledWith("tz4abc");
  });

  it("returns true when the manager key is wrapped in key", async () => {
    getManagerKeyMock.mockResolvedValue({ key: "BLpk1publickey" });
    await expect(getManagerKey("tz4abc", MAINNET)).resolves.toBe("BLpk1publickey");
  });

  it("returns false when the account is not revealed", async () => {
    getManagerKeyMock.mockResolvedValue(null);
    await expect(isAccountRevealedOnChain("tz4abc", MAINNET)).resolves.toBe(false);
    await expect(getManagerKey("tz4abc", MAINNET)).resolves.toBeUndefined();
  });
});

describe("getRpcAccountStates", () => {
  it("reads spendable and staked balances and delegate from RPC", async () => {
    const responses: Record<string, unknown> = {
      balance: "1000000",
      staked_balance: "200000",
      delegate: "tz1baker",
    };
    const fetchMock = vi.mocked(global.fetch).mockImplementation(async input => {
      const url = String(input);
      const key = url.split("/").pop()!;
      return {
        status: 200,
        ok: true,
        json: async () => responses[key],
      } as Response;
    });

    await expect(getRpcAccountStates(["tz1abc"], VIENNANET)).resolves.toEqual([
      {
        address: "tz1abc",
        balance: 1200000,
        stakedBalance: 200000,
        unstakedBalance: 0,
        delegate: "tz1baker",
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenCalledWith(
      `${VIENNANET.rpcUrl}/chains/main/blocks/head/context/contracts/tz1abc/balance`
    );
  });

  it("returns zero balances for accounts that are not allocated on chain", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      status: 404,
      ok: false,
      json: async () => ({}),
    } as Response);

    await expect(getRpcAccountStates(["tz1missing"], VIENNANET)).resolves.toEqual([
      {
        address: "tz1missing",
        balance: 0,
        stakedBalance: 0,
        unstakedBalance: 0,
        delegate: null,
      },
    ]);
  });

  it("retries a transient 503 from the RPC", async () => {
    const fetchMock = vi
      .mocked(global.fetch)
      .mockResolvedValueOnce({
        status: 503,
        ok: false,
        json: async () => ({}),
      } as Response)
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ counter: "7" }),
      } as Response);

    await expect(
      getRpcContractCounter(VIENNANET.rpcUrl, "tz1retry")
    ).resolves.toBe("7");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("propagates RPC errors when the balance fallback also fails", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      status: 500,
      ok: false,
      json: async () => [],
    } as Response);

    await expect(getRpcAccountStates(["tz1error"], VIENNANET)).rejects.toThrow(
      "RPC request failed"
    );
  });

  it("treats null staked balances and missing delegates as absent", async () => {
    vi.mocked(global.fetch).mockImplementation(async input => {
      const url = String(input);
      if (url.endsWith("/delegate")) {
        return { status: 404, ok: false, json: async () => ({}) } as Response;
      }
      const body = url.endsWith("/balance")
        ? "2000000"
        : url.endsWith("/staked_balance")
          ? null
          : "0";
      return { status: 200, ok: true, json: async () => body } as Response;
    });

    await expect(getRpcAccountStates(["tz1abc"], VIENNANET)).resolves.toEqual([
      {
        address: "tz1abc",
        balance: 2000000,
        stakedBalance: 0,
        unstakedBalance: 0,
        delegate: null,
      },
    ]);
  });
});

describe("Vienna RPC helpers", () => {
  it("reads the upgrader contract address from the node", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => "KT1UpgradeToStatefuLAccountNow2YZN5k",
    } as Response);
    await expect(getRpcUpgraderAddress(VIENNANET.rpcUrl)).resolves.toBe(
      "KT1UpgradeToStatefuLAccountNow2YZN5k"
    );
  });

  it("reads the on-chain keyring, authenticator hash and rescue key", async () => {
    const hash = "a".repeat(64);
    vi.mocked(global.fetch).mockImplementation(async input => {
      const url = String(input);
      if (url.endsWith("/authenticator_keys")) {
        return {
          status: 200,
          ok: true,
          json: async () => [
            { name: "default", key: "mdpk1" },
            { name: "rescue_key", key: "SLpk1" },
          ],
        } as Response;
      }
      if (url.endsWith("/authenticator_hash")) {
        return { status: 200, ok: true, json: async () => `0x${hash}` } as Response;
      }
      if (url.endsWith("/manager_key")) {
        return { status: 200, ok: true, json: async () => "mdpk1" } as Response;
      }
      return { status: 200, ok: true, json: async () => "SLpk1" } as Response;
    });

    await expect(getRpcKeyringState(VIENNANET.rpcUrl, "tza1")).resolves.toEqual({
      keys: [
        { name: "default", publicKey: "mdpk1" },
        { name: "rescue_key", publicKey: "SLpk1" },
      ],
      authenticatorHash: hash,
      rescueKey: "SLpk1",
      managerKey: "mdpk1",
    });
  });

  it("returns null fields for accounts that are not stateful", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => null,
    } as Response);
    await expect(getRpcKeyringState(VIENNANET.rpcUrl, "tz1abc")).resolves.toEqual({
      keys: null,
      authenticatorHash: null,
      rescueKey: null,
      managerKey: null,
    });
  });

  it("reads the chain id", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => "NetXdQprcVkpaWU",
    } as Response);
    await expect(getRpcChainId(VIENNANET.rpcUrl)).resolves.toBe("NetXdQprcVkpaWU");
  });
});

describe("getRpcDelegates", () => {
  it("fetches active delegates and sorts them by voting power", async () => {
    const fetchMock = vi.mocked(global.fetch).mockImplementation(async input => {
      const url = String(input);
      if (url.endsWith("/context/delegates?active=true")) {
        return {
          status: 200,
          ok: true,
          json: async () => ["tz1low", "tz1high"],
        } as Response;
      }
      if (url.endsWith("/context/delegates/tz1low")) {
        return { status: 200, ok: true, json: async () => ({ current_voting_power: "200" }) } as Response;
      }
      return { status: 200, ok: true, json: async () => ({ current_voting_power: "1000" }) } as Response;
    });

    await expect(getRpcDelegates(VIENNANET)).resolves.toEqual([
      { address: "tz1high", stakingBalance: 1000 },
      { address: "tz1low", stakingBalance: 200 },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      `${VIENNANET.rpcUrl}/chains/main/blocks/head/context/delegates?active=true`
    );
  });

  it("keeps a delegate listed when its detailed info fails", async () => {
    vi.mocked(global.fetch).mockImplementation(async input => {
      const url = String(input);
      if (url.endsWith("/context/delegates?active=true")) {
        return { status: 200, ok: true, json: async () => ["tz1broken", "tz1ok"] } as Response;
      }
      if (url.endsWith("/context/delegates/tz1broken")) {
        return { status: 503, ok: false, json: async () => ({}) } as Response;
      }
      return { status: 200, ok: true, json: async () => ({ current_voting_power: "300" }) } as Response;
    });

    await expect(getRpcDelegates(VIENNANET)).resolves.toEqual([
      { address: "tz1ok", stakingBalance: 300 },
      { address: "tz1broken", stakingBalance: 0 },
    ]);
  });

  it("fails when the delegates list cannot be fetched", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      status: 404,
      ok: false,
      json: async () => [],
    } as Response);

    await expect(getRpcDelegates(VIENNANET)).rejects.toThrow("RPC request failed");
  });
});
