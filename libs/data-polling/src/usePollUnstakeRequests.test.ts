import { mockImplicitAccount } from "@amami/core";
import { accountsActions, addTestAccount, makeStore } from "@amami/state";
import { mockImplicitAddress } from "@amami/tezos";
import { getPendingUnstakeRequests } from "@amami/tzkt";

import { renderHook, waitFor } from "./testUtils";
import { usePollUnstakeRequests } from "./usePollUnstakeRequests";

vi.mock("@amami/tzkt");

describe("usePollUnstakeRequests", () => {
  it("fetches the latest unstake requests for all accounts and updates the state", async () => {
    const store = makeStore();
    addTestAccount(store, mockImplicitAccount(0));
    vi.mocked(getPendingUnstakeRequests).mockResolvedValue([
      {
        staker: { address: mockImplicitAddress(0).pkh },
        amount: 123,
        cycle: 1,
        status: "finalizable",
      },
      {
        staker: { address: mockImplicitAddress(1).pkh },
        amount: 321,
        cycle: 1,
        status: "finalizable",
      },
      {
        staker: { address: mockImplicitAddress(1).pkh },
        amount: 3214,
        cycle: 3,
        status: "finalizable",
      },
    ]);

    renderHook(() => usePollUnstakeRequests(), { store });

    await waitFor(() =>
      expect(store.getState().assets.accountStates).toEqual({
        [mockImplicitAddress(0).pkh]: {
          unstakeRequests: [{ amount: 123, cycle: 1, status: "finalizable" }],
        },
        [mockImplicitAddress(1).pkh]: {
          unstakeRequests: [
            { amount: 321, cycle: 1, status: "finalizable" },
            { amount: 3214, cycle: 3, status: "finalizable" },
          ],
        },
      })
    );
  });

  it("does not request hidden accounts", async () => {
    const store = makeStore();
    const visible = mockImplicitAccount(0);
    const hidden = mockImplicitAccount(1);
    addTestAccount(store, visible);
    addTestAccount(store, hidden);
    store.dispatch(accountsActions.setAccountHidden({ pkh: hidden.address.pkh, hidden: true }));
    vi.mocked(getPendingUnstakeRequests).mockResolvedValue([]);

    renderHook(() => usePollUnstakeRequests(), { store });

    await waitFor(() =>
      expect(getPendingUnstakeRequests).toHaveBeenCalledWith(
        store.getState().networks.current,
        [visible.address.pkh]
      )
    );
  });
});
