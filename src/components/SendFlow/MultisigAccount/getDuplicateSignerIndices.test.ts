import { getDuplicateSignerIndices } from "./getDuplicateSignerIndices";

describe("getDuplicateSignerIndices", () => {
  it("returns no indices when all signers are unique", () => {
    expect(
      getDuplicateSignerIndices([{ val: "tz1aaa" }, { val: "tz1bbb" }, { val: "tz1ccc" }])
    ).toEqual(new Set());
  });

  it("returns the indices of the duplicated signers", () => {
    expect(
      getDuplicateSignerIndices([{ val: "tz1aaa" }, { val: "tz1bbb" }, { val: "tz1aaa" }])
    ).toEqual(new Set([0, 2]));
  });

  it("ignores empty values", () => {
    expect(getDuplicateSignerIndices([{ val: "" }, { val: "" }])).toEqual(new Set());
  });
});
