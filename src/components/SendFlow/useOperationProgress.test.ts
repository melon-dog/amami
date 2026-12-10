import { type AmamiStore, assetsActions, makeStore } from "@amami/state";
import { SHADOWNET } from "@amami/tezos";
import * as tzkt from "@amami/tzkt";

import { getOperationProgressState, useOperationProgress } from "./useOperationProgress";
import { act, renderHook, waitFor } from "../../mocks/testUtils";

describe("getOperationProgressState", () => {
  it("waits while TzKT has not indexed the operation", () => {
    expect(getOperationProgressState([], null, false)).toBe("waiting");
    expect(getOperationProgressState(undefined, null, false)).toBe("waiting");
  });

  it("reports inclusion and confirmation based on block finality", () => {
    const operations = [{ level: 10, status: "applied" as const }];

    expect(getOperationProgressState(operations, false, false)).toBe("included");
    expect(getOperationProgressState(operations, true, false)).toBe("confirmed");
  });

  it("reports operations that were not applied", () => {
    const operations = [{ level: 10, status: "backtracked" as const }];

    expect(getOperationProgressState(operations, false, false)).toBe("failed");
  });

  it("surfaces status lookup errors when no operation data is available", () => {
    expect(getOperationProgressState(undefined, null, true)).toBe("unavailable");
    expect(getOperationProgressState([], null, true)).toBe("unavailable");
  });
});

describe("useOperationProgress", () => {
  let store: AmamiStore;

  beforeEach(() => {
    store = makeStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("looks up the operation by hash and advances when its block is finalized", async () => {
    const appliedOperation = {
      type: "transaction",
      level: 10,
      status: "applied",
    } as const;
    const getByHash = vi.spyOn(tzkt, "getOperationsByHash").mockResolvedValue([
      appliedOperation,
    ]);
    const { result } = renderHook(() => useOperationProgress("operation-hash", SHADOWNET), {
      store,
    });

    await waitFor(() => expect(result.current.state).toBe("included"));
    expect(getByHash).toHaveBeenCalledWith("operation-hash", SHADOWNET);

    act(() => {
      store.dispatch(assetsActions.updateBlock({ cycle: 0, level: 12 }));
    });

    await waitFor(() => expect(result.current.state).toBe("confirmed"));
  });
});
