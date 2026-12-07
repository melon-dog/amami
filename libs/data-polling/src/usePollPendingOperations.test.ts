import { mockMultisigAccount } from "@amami/core";
import { getPendingOperations, multisigPendingOpsFixtures } from "@amami/multisig";
import { addTestAccount, makeStore } from "@amami/state";

import { renderHook, waitFor } from "./testUtils";
import { usePollPendingOperations } from "./usePollPendingOperations";

vi.mock("@amami/multisig", async () => ({
  ...(await vi.importActual("@amami/multisig")),
  getPendingOperations: vi.fn(),
}));

describe("usePollPendingOperations", () => {
  it("fetches pending operations and updates the state", async () => {
    const store = makeStore();
    vi.mocked(getPendingOperations).mockResolvedValue(multisigPendingOpsFixtures);
    addTestAccount(store, mockMultisigAccount(0));

    renderHook(() => usePollPendingOperations(), { store });

    const bigMapId = multisigPendingOpsFixtures[0].bigmapId;
    await waitFor(() =>
      expect(store.getState().multisigs.pendingOperations).toEqual({
        [bigMapId]: multisigPendingOpsFixtures,
      })
    );
  });
});
