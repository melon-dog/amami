import {
  GHOSTNET,
  MAINNET,
  NetworkIndexerUnavailableError,
  SHADOWNET,
  VIENNANET,
  getObjktUrl,
  getTzktApiUrl,
  hasIndexer,
  isDefault,
} from "./Network";

describe("Network", () => {
  describe("isDefault", () => {
    it("returns true for MAINNET and SHADOWNET", () => {
      expect(isDefault(MAINNET)).toBe(true);
      expect(isDefault(SHADOWNET)).toBe(true);
    });

    it("returns false for the sunset ghostnet", () => {
      expect(isDefault(GHOSTNET)).toBe(false);
    });

    it("keeps the official Vienna testnet out of the default networks", () => {
      expect(isDefault(VIENNANET)).toBe(false);
      expect(VIENNANET.rpcUrl).toBe("https://rpc.viennanet.teztnets.com");
      expect(VIENNANET.experimental).toBe(true);
    });
  });

  describe("default RPCs", () => {
    it("uses the public Octez RPC endpoints", () => {
      expect(MAINNET.rpcUrl).toBe("https://tezos-mainnet.octez.io");
      expect(SHADOWNET.rpcUrl).toBe("https://tezos-shadownet.octez.io");
    });
  });

  describe("indexer helpers", () => {
    it("reports and returns the TzKT API URL when configured", () => {
      expect(hasIndexer(MAINNET)).toBe(true);
      expect(getTzktApiUrl(MAINNET)).toBe("https://api.mainnet.tzkt.io");
    });

    it("rejects RPC-only networks with a typed error", () => {
      expect(hasIndexer(VIENNANET)).toBe(false);
      expect(() => getTzktApiUrl(VIENNANET)).toThrow(NetworkIndexerUnavailableError);
      expect(() => getTzktApiUrl({ ...MAINNET, tzktApiUrl: "" })).toThrow(
        'Network "mainnet" has no TzKT indexer configured.'
      );
    });

    it("returns false for custom networks", () => {
      expect(isDefault({ ...MAINNET, name: "custom" })).toEqual(false);
    });
  });

  describe("getObjktUrl", () => {
    it("returns the Shadownet marketplace on Shadownet", () => {
      expect(getObjktUrl(SHADOWNET)).toBe("https://shadownet.objkt.com/");
    });

    it("returns the main marketplace on other networks", () => {
      expect(getObjktUrl(MAINNET)).toBe("https://objkt.com");
    });
  });
});
