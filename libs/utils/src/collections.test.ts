import { merge, setWith } from "./collections";

describe("merge", () => {
  it("merges nested objects and overrides scalars", () => {
    const target: { a: number; nested: Record<string, number> } = { a: 1, nested: { b: 2 } };
    merge(target, { a: 3, nested: { c: 4 } });

    expect(target).toEqual({ a: 3, nested: { b: 2, c: 4 } });
  });

  it("ignores prototype pollution keys", () => {
    const target = { a: 1 };
    const malicious = JSON.parse(
      '{"__proto__": {"polluted": true}, "constructor": {"polluted": true}, "prototype": {"polluted": true}}'
    );

    merge(target, malicious);

    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(target).toEqual({ a: 1 });
  });
});

describe("setWith", () => {
  it("sets nested values", () => {
    const target: Record<string, unknown> = {};
    setWith(target, ["a", "b"], 1);

    expect(target).toEqual({ a: { b: 1 } });
  });

  it("ignores unsafe path segments", () => {
    const target: Record<string, unknown> = {};
    setWith(target, ["__proto__", "polluted"], true);
    setWith(target, ["constructor", "polluted"], true);

    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(target).toEqual({});
  });
});
