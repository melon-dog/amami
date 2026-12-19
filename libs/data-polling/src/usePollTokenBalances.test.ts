import { mockImplicitAccount, mockNFTToken } from "@amami/core";
import { accountsActions, addTestAccount, makeStore } from "@amami/state";
import { mockImplicitAddress } from "@amami/tezos";
import { getTokenBalances } from "@amami/tzkt";
import { waitFor } from "@testing-library/react";

import { renderHook } from "./testUtils";
import { usePollTokenBalances } from "./usePollTokenBalances";

vi.mock("@amami/tzkt");

describe("usePollTokenBalances", () => {
  it("fetches token balances and updates the state", async () => {
    const store = makeStore();
    vi.mocked(getTokenBalances).mockResolvedValue([
      mockNFTToken(0, mockImplicitAddress(0).pkh),
      mockNFTToken(1, mockImplicitAddress(0).pkh, { balance: "5" }),
      mockNFTToken(0, mockImplicitAddress(1).pkh, { lastLevel: 5 }),
    ]);

    renderHook(() => usePollTokenBalances(), { store });

    await waitFor(() =>
      expect(store.getState().assets.accountStates).toEqual({
        [mockImplicitAddress(0).pkh]: {
          tokens: [
            {
              balance: "1",
              contract: "KT1QuofAgnsWffHzLA7D78rxytJruGHDe7XG",
              lastLevel: undefined,
              tokenId: "0",
            },
            {
              balance: "5",
              contract: "KT1CSKPf2jeLpMmrgKquN2bCjBTkAcAdRVDy",
              lastLevel: undefined,
              tokenId: "1",
            },
          ],
        },
        [mockImplicitAddress(1).pkh]: {
          tokens: [
            {
              balance: "1",
              contract: "KT1QuofAgnsWffHzLA7D78rxytJruGHDe7XG",
              lastLevel: 5,
              tokenId: "0",
            },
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
    vi.mocked(getTokenBalances).mockResolvedValue([]);

    renderHook(() => usePollTokenBalances(), { store });

    await waitFor(() =>
      expect(getTokenBalances).toHaveBeenCalledWith(
        [visible.address.pkh],
        store.getState().networks.current
      )
    );
  });
});
