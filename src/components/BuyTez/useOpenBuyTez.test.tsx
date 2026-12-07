import { type AmamiStore, makeStore, networksActions } from "@amami/state";
import { SHADOWNET } from "@amami/tezos";

import { MAINNET_BUY_TEZ_URL, useOpenBuyTez } from "./useOpenBuyTez";
import { act, renderHook } from "../../mocks/testUtils";

const expectWindowOpened = (url: string) =>
  expect(window.open).toHaveBeenCalledWith(url, "_blank", "noopener,noreferrer");

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  vi.spyOn(window, "open").mockImplementation(() => null);
});

describe("useOpenBuyTez", () => {
  it("opens tezos.com on mainnet", () => {
    const {
      result: { current: openBuyTez },
    } = renderHook(() => useOpenBuyTez(), { store });

    act(() => openBuyTez());

    expectWindowOpened(MAINNET_BUY_TEZ_URL);
  });

  it("opens the network faucet on other networks", () => {
    store.dispatch(networksActions.setCurrent(SHADOWNET));

    const {
      result: { current: openBuyTez },
    } = renderHook(() => useOpenBuyTez(), { store });

    act(() => openBuyTez());

    expectWindowOpened(SHADOWNET.buyTezUrl!);
  });

  it("does nothing if the network has no buy-tez url", () => {
    store.dispatch(networksActions.setCurrent({ ...SHADOWNET, buyTezUrl: undefined }));

    const {
      result: { current: openBuyTez },
    } = renderHook(() => useOpenBuyTez(), { store });

    act(() => openBuyTez());

    expect(window.open).not.toHaveBeenCalled();
  });
});
