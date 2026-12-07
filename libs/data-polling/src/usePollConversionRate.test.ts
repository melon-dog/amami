import { makeStore } from "@amami/state";
import { getTezosPriceInUSD } from "@amami/tzkt";

import { renderHook, waitFor } from "./testUtils";
import { usePollConversionRate } from "./usePollConversionRate";

vi.mock("@amami/tzkt");

describe("usePollConversionRate", () => {
  it("fetches conversion rate and updates the state", async () => {
    const store = makeStore();

    vi.mocked(getTezosPriceInUSD).mockResolvedValue(123);

    renderHook(() => usePollConversionRate(), { store });

    await waitFor(() => expect(store.getState().assets.conversionRate).toEqual(123));
  });
});
