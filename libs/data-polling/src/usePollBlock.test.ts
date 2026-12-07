import { makeStore } from "@amami/state";
import { getLatestBlock } from "@amami/tzkt";

import { renderHook, waitFor } from "./testUtils";
import { usePollBlock } from "./usePollBlock";

vi.mock("@amami/tzkt");

describe("usePollBlock", () => {
  it("fetches the latest block and updates the state", async () => {
    const store = makeStore();
    vi.mocked(getLatestBlock).mockResolvedValue({ level: 123, cycle: 5 });

    renderHook(() => usePollBlock(), { store });

    await waitFor(() => expect(store.getState().assets.block).toEqual({ level: 123, cycle: 5 }));
  });
});
