import { safeExternalHref } from "./safe-external-href";

describe("safeExternalHref", () => {
  it("keeps http, https, mailto and same-origin paths", () => {
    expect(safeExternalHref("https://tzkt.io/transactions/5")).toBe(
      "https://tzkt.io/transactions/5"
    );
    expect(safeExternalHref("http://localhost:3000")).toBe("http://localhost:3000");
    expect(safeExternalHref("mailto:support@amami.jtez.xyz")).toBe(
      "mailto:support@amami.jtez.xyz"
    );
    expect(safeExternalHref("/tos")).toBe("/tos");
  });

  it("drops executable and unknown schemes", () => {
    expect(safeExternalHref("javascript:alert(1)")).toBeUndefined();
    expect(safeExternalHref("data:text/html,<script>1</script>")).toBeUndefined();
    expect(safeExternalHref("vbscript:msgbox")).toBeUndefined();
    expect(safeExternalHref("ftp://example.com")).toBeUndefined();
  });

  it("drops scheme smuggling through whitespace and control characters", () => {
    expect(safeExternalHref(" javascript:alert(1)")).toBeUndefined();
    expect(safeExternalHref("java\tscript:alert(1)")).toBeUndefined();
    expect(safeExternalHref("java\nscript:alert(1)")).toBeUndefined();
    expect(safeExternalHref("\u0000javascript:alert(1)")).toBeUndefined();
  });

  it("drops protocol-relative and empty hrefs", () => {
    expect(safeExternalHref("//evil.example.com")).toBeUndefined();
    expect(safeExternalHref("")).toBeUndefined();
    expect(safeExternalHref(undefined)).toBeUndefined();
    expect(safeExternalHref(null)).toBeUndefined();
  });

  it("drops malformed URLs", () => {
    expect(safeExternalHref("https://")).toBeUndefined();
    expect(safeExternalHref("https:\\\\example.com")).toBeUndefined();
  });
});
