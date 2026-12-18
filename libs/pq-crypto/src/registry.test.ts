import { UNSUPPORTED_SCHEME_ERROR } from "./errors";
import { getScheme, signatureSchemes } from "./registry";
import { type SchemeId } from "./types";

describe("signature scheme registry", () => {
  it("declares exactly the two post-quantum schemes accepted by Vienna", () => {
    expect(Object.keys(signatureSchemes).sort()).toEqual([
      "ml-dsa-44",
      "slh-dsa-sha2-128s",
    ]);
  });

  it("exposes stateless tagless implementations", () => {
    expect(getScheme("ml-dsa-44").stateful).toBe(false);
    expect(getScheme("slh-dsa-sha2-128s").stateful).toBe(false);
  });

  it("rejects unknown schemes at runtime", () => {
    expect(() => getScheme("faest-128f" as unknown as SchemeId)).toThrow(
      UNSUPPORTED_SCHEME_ERROR
    );
  });
});
