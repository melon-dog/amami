import {
  LEGACY_MIGRATION_FLAG,
  applyLegacyBackup,
  hasCompletedLegacyMigration,
  prepareLegacyBackup,
} from "./legacy-migration";

const legacyBackup = (overrides: Record<string, unknown> = {}) => ({
  "persist:accounts": {
    items: JSON.stringify([{ type: "ledger" }]),
  },
  "persist:root": {},
  ...overrides,
});

describe("prepareLegacyBackup", () => {
  it("normalizes the objects produced by the Electron main process", () => {
    const prepared = prepareLegacyBackup(legacyBackup());

    expect(JSON.parse(prepared["persist:accounts"]).items).toBe(
      JSON.stringify([{ type: "ledger" }])
    );
    expect(JSON.parse(prepared["persist:root"])).toEqual({});
  });

  it("rejects a backup without one of the persisted keys", () => {
    expect(() =>
      prepareLegacyBackup({
        "persist:accounts": legacyBackup()["persist:accounts"],
      })
    ).toThrow("Invalid backup file.");
  });

  it("rejects the literal string undefined", () => {
    expect(() =>
      prepareLegacyBackup(legacyBackup({ "persist:root": "undefined" }))
    ).toThrow("Invalid backup file.");
  });

  it("rejects a backup without supported accounts", () => {
    expect(() =>
      prepareLegacyBackup(
        legacyBackup({
          "persist:accounts": { items: "[]" },
        })
      )
    ).toThrow("The backup does not contain any supported accounts.");
  });
});

describe("applyLegacyBackup", () => {
  const backup = {
    "persist:accounts": JSON.stringify({ items: "[]" }),
    "persist:root": "{}",
  };

  it("writes only the persisted keys and the flag last", () => {
    applyLegacyBackup(backup);

    expect(localStorage.getItem("persist:accounts")).toBe(backup["persist:accounts"]);
    expect(localStorage.getItem("persist:root")).toBe(backup["persist:root"]);
    expect(hasCompletedLegacyMigration()).toBe(true);
    expect(vi.mocked(localStorage.setItem).mock.calls.map(([key]) => key)).toEqual([
      "persist:accounts",
      "persist:root",
      LEGACY_MIGRATION_FLAG,
    ]);
  });

  it("restores the previous values if a write fails", () => {
    localStorage.setItem("persist:accounts", "old-accounts");
    localStorage.setItem("persist:root", "old-root");

    const setItem = vi.mocked(localStorage.setItem);
    const originalImplementation = setItem.getMockImplementation();
    let calls = 0;

    setItem.mockImplementation((key, value) => {
      calls += 1;

      if (calls === 2) {
        throw new Error("localStorage is full");
      }

      return originalImplementation?.(key, value);
    });

    expect(() => applyLegacyBackup(backup)).toThrow("localStorage is full");
    expect(localStorage.getItem("persist:accounts")).toBe("old-accounts");
    expect(localStorage.getItem("persist:root")).toBe("old-root");
    expect(hasCompletedLegacyMigration()).toBe(false);
  });
});
