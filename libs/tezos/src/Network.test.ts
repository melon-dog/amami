import {
  GHOSTNET,
  MAINNET,
  NetworkIndexerUnavailableError,
  QUANTUMNET,
  SHADOWNET,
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

    it("keeps the developer-only Quantumnet out of the default networks", () => {
      expect(isDefault(QUANTUMNET)).toBe(false);
      expect(QUANTUMNET.rpcUrl).toBe("https://quantumnet.pqpark.dal.nomadic-labs.com/rpc");
      expect(QUANTUMNET.experimental).toBe(true);
    });
  });

  describe("indexer helpers", () => {
    it("reports and returns the TzKT API URL when configured", () => {
      expect(hasIndexer(MAINNET)).toBe(true);
      expect(getTzktApiUrl(MAINNET)).toBe("https://api.mainnet.tzkt.io");
    });

    it("rejects RPC-only networks with a typed error", () => {
      expect(hasIndexer(QUANTUMNET)).toBe(false);
      expect(() => getTzktApiUrl(QUANTUMNET)).toThrow(NetworkIndexerUnavailableError);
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
