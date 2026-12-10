import { WalletClient } from "@amami/state";

import { LEGACY_MIGRATION_FLAG } from "./legacy-migration";
import { offboardKeepingSettings, offboardWallet } from "./offboard";
import { persistor } from "./persistor";

vi.mock("./persistor", () => ({
  persistor: {
    flush: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    persist: vi.fn(),
  },
}));

describe("offboarding", () => {
  const offboard = vi.fn().mockResolvedValue(undefined);
  const cleanup = vi.fn().mockResolvedValue(undefined);
  const originalLocation = window.location;
  const replace = vi.fn();

  beforeEach(() => {
    vi.spyOn(WalletClient, "destroy").mockResolvedValue(undefined);
    delete (window as any).location;
    (window as any).location = { replace };
    Object.defineProperty(window, "electronAPI", {
      configurable: true,
      value: {
        offboardWallet: offboard,
        cleanupLegacyWalletData: cleanup,
      },
    });
  });

  afterEach(() => {
    (window as any).location = originalLocation;
  });

  it("removes all local data during a full offboarding", async () => {
    localStorage.setItem("persist:accounts", "accounts");
    localStorage.setItem("persist:root", "root");

    await offboardWallet();

    expect(WalletClient.destroy).toHaveBeenCalled();
    expect(persistor.pause).toHaveBeenCalled();
    expect(offboard).toHaveBeenCalled();
    expect(localStorage.getItem("persist:accounts")).toBeNull();
    expect(localStorage.getItem("persist:root")).toBeNull();
    expect(localStorage.getItem(LEGACY_MIGRATION_FLAG)).toBe("true");
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("keeps contacts and settings when removing the last account", async () => {
    localStorage.setItem("persist:accounts", "accounts");
    localStorage.setItem("persist:root", "root");

    await offboardKeepingSettings();

    expect(persistor.pause).toHaveBeenCalled();
    expect(persistor.flush).toHaveBeenCalled();
    expect(cleanup).toHaveBeenCalled();
    expect(offboard).not.toHaveBeenCalled();
    expect(localStorage.getItem("persist:accounts")).toBeNull();
    expect(localStorage.getItem("persist:root")).toBe("root");
    expect(localStorage.getItem(LEGACY_MIGRATION_FLAG)).toBe("true");
    expect(replace).toHaveBeenCalledWith("/");
  });
});
