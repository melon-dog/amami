import { safeExternalUrl } from "./helpers";

describe("safeExternalUrl", () => {
  it("allows HTTPS URLs", () => {
    expect(safeExternalUrl("https://example.com", ["transactions", 12])).toBe(
      "https://example.com/transactions/12"
    );
  });

  it("encodes path segments", () => {
    expect(safeExternalUrl("https://example.com", ["hello/world", "#fragment"])).toBe(
      "https://example.com/hello%2Fworld/%23fragment"
    );
  });

  it("rejects non-web protocols", () => {
    expect(safeExternalUrl("javascript:alert(1)")).toBeUndefined();
  });
});
