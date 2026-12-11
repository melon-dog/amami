import { merge, setWith } from "./collections";

describe("collection mutation helpers", () => {
  it("does not merge prototype-polluting keys", () => {
    const target: Record<string, unknown> = { safe: true };

    merge(target, JSON.parse('{"__proto__":{"polluted":true},"safe":false}') as object);

    expect(target.safe).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("does not set prototype-polluting paths", () => {
    const target: Record<string, unknown> = {};

    setWith(target, ["__proto__", "polluted"], true);

    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
