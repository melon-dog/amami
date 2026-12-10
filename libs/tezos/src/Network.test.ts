import { GHOSTNET, MAINNET, SHADOWNET, getObjktUrl, isDefault } from "./Network";

describe("Network", () => {
  describe("isDefault", () => {
    it("returns true for MAINNET and SHADOWNET", () => {
      expect(isDefault(MAINNET)).toBe(true);
      expect(isDefault(SHADOWNET)).toBe(true);
    });

    it("returns false for the sunset ghostnet", () => {
      expect(isDefault(GHOSTNET)).toBe(false);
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
