import { type AmamiStore, assetsActions, makeStore } from "@amami/state";

import { TopBar } from "./TopBar";
import { act, fireEvent, render, screen } from "../mocks/testUtils";

const NOW = new Date("2023-03-27T14:15:09.760Z");
const LAST_UPDATE = new Date(NOW.getTime() - 30_000).toUTCString();

const setup = (): AmamiStore => {
  const store = makeStore();
  act(() => {
    store.dispatch(assetsActions.setLastTimeUpdated(LAST_UPDATE));
  });
  render(<TopBar title="Accounts" />, { store });
  return store;
};

const finishManualRefetch = (store: AmamiStore) => {
  act(() => {
    store.dispatch(assetsActions.setIsLoading(true));
  });
  act(() => {
    store.dispatch(assetsActions.setIsLoading(false));
  });
};

describe("<TopBar />", () => {
  describe("update button", () => {
    it("does not show any feedback when the data is updated by polling", () => {
      const store = setup();

      act(() => {
        store.dispatch(assetsActions.setIsLoading(true));
      });
      act(() => {
        store.dispatch(assetsActions.setIsLoading(false));
        store.dispatch(assetsActions.setLastTimeUpdated(new Date().toUTCString()));
      });

      expect(screen.getByText("Updated just now")).toHaveClass("opacity-0");
      expect(screen.getByTestId("refetch-button")).toBeEnabled();
    });

    it("shows the loading state only during a manual refetch", () => {
      const store = setup();

      fireEvent.click(screen.getByTestId("refetch-button"));
      act(() => {
        store.dispatch(assetsActions.setIsLoading(true));
      });

      expect(screen.getByTestId("refetch-button")).toBeDisabled();

      act(() => {
        store.dispatch(assetsActions.setIsLoading(false));
      });

      expect(screen.getByTestId("refetch-button")).toBeDisabled();
      expect(screen.getByText("Updated just now")).toHaveClass("opacity-100");
    });

    it("shows 'Updated just now' after a manual refetch finishes", () => {
      const store = setup();

      fireEvent.click(screen.getByTestId("refetch-button"));
      finishManualRefetch(store);

      expect(store.getState().assets.refetchTrigger).toBe(1);
      expect(screen.getByText("Updated just now")).toBeInTheDocument();
    });

    it("hides 'Updated just now' after the animation finishes", () => {
      vi.useFakeTimers();
      try {
        vi.setSystemTime(NOW);
        const store = setup();

        fireEvent.click(screen.getByTestId("refetch-button"));
        finishManualRefetch(store);

        expect(screen.getByText("Updated just now")).toBeInTheDocument();

        act(() => {
          vi.advanceTimersByTime(3500);
        });

        expect(screen.getByText("Updated just now")).toHaveClass("opacity-0");
      } finally {
        vi.clearAllTimers();
        vi.useRealTimers();
      }
    });
  });
});
