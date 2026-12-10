import { act, renderHook, waitFor } from "@testing-library/react";

import { LEGACY_MIGRATION_FLAG } from "./legacy-migration";
import { useLegacyMigration } from "./useLegacyMigration";

vi.mock("./persistor", () => ({
  persistor: {
    flush: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    persist: vi.fn(),
  },
}));

const legacyData = {
  "persist:accounts": { items: JSON.stringify([{ type: "ledger" }]) },
  "persist:root": {},
};

describe("useLegacyMigration", () => {
  const originalLocation = window.location;
  const reload = vi.fn();
  const getLegacyBackup = vi.fn();
  const retryLegacyBackup = vi.fn();
  const completeLegacyMigration = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    delete (window as any).location;
    (window as any).location = { reload };

    Object.defineProperty(window, "electronAPI", {
      configurable: true,
      value: {
        completeLegacyMigration,
        getLegacyBackup,
        retryLegacyBackup,
      },
    });
  });

  afterEach(() => {
    (window as any).location = originalLocation;
  });

  it("marks the migration as completed when there is no legacy backup", async () => {
    getLegacyBackup.mockResolvedValue({ status: "none" });

    const { result } = renderHook(() => useLegacyMigration());

    await waitFor(() => expect(result.current.state.status).toBe("done"));
    expect(localStorage.getItem(LEGACY_MIGRATION_FLAG)).toBe("true");
    expect(reload).not.toHaveBeenCalled();
  });

  it("applies a valid legacy backup and reloads the app", async () => {
    getLegacyBackup.mockResolvedValue({ status: "ready", data: legacyData });

    const { result } = renderHook(() => useLegacyMigration());

    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(result.current.state.status).toBe("checking");
    expect(localStorage.getItem("persist:accounts")).toBeTruthy();
    expect(localStorage.getItem("persist:root")).toBe("{}");
    expect(localStorage.getItem(LEGACY_MIGRATION_FLAG)).toBe("true");
    expect(completeLegacyMigration).toHaveBeenCalled();
  });

  it("exposes an error and retries with a regenerated backup", async () => {
    getLegacyBackup.mockResolvedValue({ status: "error" });
    retryLegacyBackup.mockResolvedValue({ status: "none" });

    const { result } = renderHook(() => useLegacyMigration());

    await waitFor(() => expect(result.current.state.status).toBe("error"));
    expect(localStorage.getItem(LEGACY_MIGRATION_FLAG)).toBeNull();

    act(() => result.current.retry());

    await waitFor(() => expect(retryLegacyBackup).toHaveBeenCalled());
    await waitFor(() => expect(result.current.state.status).toBe("done"));
  });
});
