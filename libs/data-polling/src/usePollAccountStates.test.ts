import { mockImplicitAccount, rawAccountFixture } from "@amami/core";
import { accountsActions, addTestAccount, makeStore, networksActions } from "@amami/state";
import { VIENNANET, mockImplicitAddress } from "@amami/tezos";
import { getAccounts } from "@amami/tzkt";

import { renderHook, waitFor } from "./testUtils";
import { usePollAccountStates } from "./usePollAccountStates";

vi.mock("@amami/tzkt");

describe("usePollAccountStates", () => {
  it("fetches tez balances and updates the state", async () => {
    const store = makeStore();

    vi.mocked(getAccounts).mockResolvedValue([
      rawAccountFixture({
        address: mockImplicitAddress(0).pkh,
        balance: 1230,
        stakedBalance: 123,
        unstakedBalance: 321,
        delegate: null,
      }),
      rawAccountFixture({
        address: mockImplicitAddress(1).pkh,
        balance: 6455,
        stakedBalance: 1234,
        unstakedBalance: 3214,
        delegate: { address: mockImplicitAddress(0).pkh },
      }),
      rawAccountFixture({
        address: mockImplicitAddress(2).pkh,
        balance: 8760,
        stakedBalance: 1234,
        unstakedBalance: 3214,
        delegate: { address: mockImplicitAddress(0).pkh, alias: "Some baker" },
      }),
    ]);

    renderHook(() => usePollAccountStates(), { store });

    await waitFor(() =>
      expect(store.getState().assets.accountStates).toEqual({
        [mockImplicitAddress(0).pkh]: {
          balance: 786,
          stakedBalance: 123,
          delegate: null,
        },
        [mockImplicitAddress(1).pkh]: {
          balance: 2007,
          stakedBalance: 1234,
          delegate: { address: mockImplicitAddress(0).pkh },
        },
        [mockImplicitAddress(2).pkh]: {
          balance: 4312,
          stakedBalance: 1234,
          delegate: { address: mockImplicitAddress(0).pkh, alias: "Some baker" },
        },
      })
    );
  });

  it("polls account balances on RPC-only networks", async () => {
    const store = makeStore();
    const account = mockImplicitAccount(0);
    addTestAccount(store, account);
    store.dispatch(networksActions.setCurrent(VIENNANET));
    vi.mocked(getAccounts).mockResolvedValue([
      rawAccountFixture({
        address: account.address.pkh,
        balance: 5_000_000,
        stakedBalance: 100_000,
        unstakedBalance: 0,
        delegate: null,
      }),
    ]);

    renderHook(() => usePollAccountStates(), { store });

    await waitFor(() =>
      expect(store.getState().assets.accountStates[account.address.pkh]).toEqual({
        balance: 4_900_000,
        stakedBalance: 100_000,
        delegate: null,
      })
    );
    expect(getAccounts).toHaveBeenCalledWith([account.address.pkh], VIENNANET);
  });

  it("does not request hidden accounts", async () => {
    const store = makeStore();
    const visible = mockImplicitAccount(0);
    const hidden = mockImplicitAccount(1);
    addTestAccount(store, visible);
    addTestAccount(store, hidden);
    store.dispatch(accountsActions.setAccountHidden({ pkh: hidden.address.pkh, hidden: true }));
    vi.mocked(getAccounts).mockResolvedValue([]);

    renderHook(() => usePollAccountStates(), { store });

    await waitFor(() =>
      expect(getAccounts).toHaveBeenCalledWith(
        [visible.address.pkh],
        store.getState().networks.current
      )
    );
  });
});
