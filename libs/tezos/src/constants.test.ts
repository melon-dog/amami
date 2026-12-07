import { TEZ } from "./constants";

describe("TEZ", () => {
  it("should return ꜩ by default", () => {
    expect(TEZ).toBe("ꜩ");
  });

  it("should return ꜩ for iOS", async () => {
    Object.defineProperty(navigator, "userAgent", {
      value:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 14_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)",
    });

    // Reset the module graph so constants picks up the mocked navigator.
    vi.resetModules();
    const constants = await import("./constants");

    expect(constants.TEZ).toBe("ꜩ");
  });
});
