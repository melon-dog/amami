import { mockImplicitAccount, mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  assetsActions,
  makeStore,
  networksActions,
} from "@amami/state";
import { BLOCK_TIME, MAINNET } from "@amami/tezos";
import {
  type TzktCombinedOperation,
  getCombinedOperations,
  getRelatedTokenTransfers,
  mockTzktTezTransfer,
} from "@amami/tzkt";

import { OperationsView } from "./OperationsView";
import { act, fireEvent, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

vi.mock("@amami/tzkt", async () => ({
  ...(await vi.importActual("@amami/tzkt")),
  getCombinedOperations: vi.fn(),
  getRelatedTokenTransfers: vi.fn(),
}));

const NOW = new Date("2023-03-27T14:15:09.760Z");

const OperationsViewHarness = ({ visible }: { visible: boolean }) =>
  visible ? <OperationsView /> : null;

const mockOperation = (id: number, amount: number) =>
  ({
    ...mockTzktTezTransfer(
      mockImplicitAccount(0).address.pkh,
      mockMnemonicAccount(1).address.pkh,
      amount
    ),
    id,
  }) as TzktCombinedOperation;

let store: AmamiStore;
beforeEach(() => {
  store = makeStore();
});

afterEach(() => {
  vi.setSystemTime(NOW);
});

describe("OperationsView", () => {
  beforeEach(() => {
    addTestAccount(store, mockMnemonicAccount(1));
    addTestAccount(store, mockMnemonicAccount(2));
    store.dispatch(networksActions.setCurrent(MAINNET));
  });

  it("doesn't fetch operations when all visible accounts are hidden", async () => {
    vi.mocked(getCombinedOperations).mockClear();
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: mockMnemonicAccount(1).address.pkh, hidden: true })
    );
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: mockMnemonicAccount(2).address.pkh, hidden: true })
    );

    render(<OperationsView />, { store });

    await waitFor(() => expect(screen.getByTestId("empty-state-message")).toBeVisible());
    expect(getCombinedOperations).not.toHaveBeenCalled();
  });

  it("shows a skeleton while operations are loading", async () => {    let resolveOperations: ((operations: TzktCombinedOperation[]) => void) | undefined;
    const operationsPromise = new Promise<TzktCombinedOperation[]>(resolve => {
      resolveOperations = resolve;
    });
    vi.mocked(getCombinedOperations).mockReturnValue(operationsPromise);
    vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

    render(<OperationsView />, { store });

    expect(await screen.findByTestId("operations-skeleton")).toBeVisible();
    expect(screen.queryByTestId("empty-state-message")).not.toBeInTheDocument();

    resolveOperations?.([]);
    await waitFor(() =>
      expect(screen.queryByTestId("operations-skeleton")).not.toBeInTheDocument()
    );
  });

  describe("without operations", () => {
    beforeEach(() => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);
    });

    it("displays an empty state when no account filter applied", async () => {
      render(<OperationsView />, { store });

      await waitFor(() => {
        expect(screen.getByTestId("empty-state-message")).toBeVisible();
      });
      expect(screen.getByText("No operations to show")).toBeVisible();
      expect(screen.getByText("Your operations history will appear here...")).toBeVisible();
      expect(screen.queryByTestId("view-all-operations-button")).not.toBeInTheDocument();
    });

    it("displays an empty state when account filter applied", async () => {
      const user = userEvent.setup();
      render(<OperationsView />, { store });

      // filter by one of the accounts
      await act(() => user.click(screen.getByTestId("account-filter")));
      await act(() => user.click(screen.getAllByTestId("account-list-row")[0]));
      expect(screen.getAllByTestId("account-pill")).toHaveLength(1);

      await waitFor(() => expect(screen.getByTestId("empty-state-message")).toBeVisible());
      expect(screen.getByText("No operations to show")).toBeVisible();
      expect(screen.getByText("Your operations history will appear here...")).toBeVisible();
      expect(screen.queryByTestId("view-all-operations-button")).not.toBeInTheDocument();
    });
  });

  describe("with operations", () => {
    beforeEach(() => {
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);
      vi.mocked(getCombinedOperations).mockResolvedValue([
        {
          ...mockTzktTezTransfer(
            mockMnemonicAccount(1).address.pkh,
            mockImplicitAccount(0).address.pkh,
            1000000
          ),
          id: 1,
        } as TzktCombinedOperation,
        {
          ...mockTzktTezTransfer(
            mockImplicitAccount(0).address.pkh,
            mockMnemonicAccount(1).address.pkh,
            2000000
          ),
          id: 2,
        } as TzktCombinedOperation,
      ]);
    });

    it("hides empty state component", async () => {
      render(<OperationsView />, { store });

      await waitFor(() => {
        expect(screen.queryByTestId("empty-state-message")).not.toBeInTheDocument();
      });
    });

    it("keeps the operations cached when navigating away and back", async () => {
      const { rerender } = render(<OperationsViewHarness visible />, { store });

      await waitFor(() => {
        expect(screen.getAllByTestId("operation-tile-transaction")).toHaveLength(2);
      });
      expect(getCombinedOperations).toHaveBeenCalledTimes(1);

      rerender(<OperationsViewHarness visible={false} />);
      rerender(<OperationsViewHarness visible />);

      expect(screen.queryByTestId("operations-skeleton")).not.toBeInTheDocument();
      expect(screen.getAllByTestId("operation-tile-transaction")).toHaveLength(2);
      expect(getCombinedOperations).toHaveBeenCalledTimes(1);
    });

    it("refreshes the newest page on remount when the cache is older than a block", async () => {
      const { rerender } = render(<OperationsViewHarness visible />, { store });

      await waitFor(() => {
        expect(screen.getAllByTestId("operation-tile-transaction")).toHaveLength(2);
      });
      expect(getCombinedOperations).toHaveBeenCalledTimes(1);

      vi.mocked(getCombinedOperations).mockResolvedValueOnce([mockOperation(3, 3000000)]);
      vi.setSystemTime(new Date(Date.now() + BLOCK_TIME));

      rerender(<OperationsViewHarness visible={false} />);
      rerender(<OperationsViewHarness visible />);

      await waitFor(() => expect(getCombinedOperations).toHaveBeenCalledTimes(2));
      expect(screen.queryByTestId("operations-skeleton")).not.toBeInTheDocument();
    });

    it("refreshes the operations without showing the skeleton", async () => {
      render(<OperationsView />, { store });

      await waitFor(() => {
        expect(screen.getAllByTestId("operation-tile-transaction")).toHaveLength(2);
      });
      expect(getCombinedOperations).toHaveBeenCalledTimes(1);

      vi.mocked(getCombinedOperations).mockResolvedValueOnce([mockOperation(3, 3000000)]);

      act(() => {
        store.dispatch(assetsActions.refetch());
      });

      expect(screen.queryByTestId("operations-skeleton")).not.toBeInTheDocument();
      await waitFor(() => {
        expect(getCombinedOperations).toHaveBeenCalledTimes(2);
        expect(screen.getAllByTestId("operation-tile-transaction")).toHaveLength(3);
      });
    });

    it("renders only the initial batch of a long list", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue(
        Array.from({ length: 40 }, (_, i) => mockOperation(i + 1, 1000000))
      );

      render(<OperationsView />, { store });

      await waitFor(() => expect(screen.getByTestId("operation-row-40")).toBeInTheDocument());

      expect(screen.getAllByTestId(/^operation-row-/)).toHaveLength(24);
      expect(screen.getByTestId("operation-row-17")).toBeInTheDocument();
      expect(screen.queryByTestId("operation-row-16")).not.toBeInTheDocument();
    });

    it("reveals more operations when scrolling to the bottom", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue(
        Array.from({ length: 40 }, (_, i) => mockOperation(i + 1, 1000000))
      );

      render(<OperationsView />, { store });

      await waitFor(() => expect(screen.getByTestId("operation-row-40")).toBeInTheDocument());

      const list = screen.getByTestId("operations-list");
      Object.defineProperties(list, {
        clientHeight: { configurable: true, value: 500 },
        scrollHeight: { configurable: true, value: 1080 },
        scrollTop: { configurable: true, value: 580 },
      });
      fireEvent.scroll(list);

      expect(screen.getAllByTestId(/^operation-row-/)).toHaveLength(36);
      expect(screen.getByTestId("operation-row-16")).toBeInTheDocument();
      expect(screen.queryByTestId("operation-row-4")).not.toBeInTheDocument();
    });

    it("loads the next page when the rendered operations are exhausted", async () => {
      render(<OperationsView />, { store });

      await waitFor(() => {
        expect(screen.getAllByTestId("operation-tile-transaction")).toHaveLength(2);
      });
      expect(getCombinedOperations).toHaveBeenCalledTimes(1);

      vi.mocked(getCombinedOperations).mockResolvedValueOnce([mockOperation(3, 3000000)]);

      const list = screen.getByTestId("operations-list");
      Object.defineProperties(list, {
        clientHeight: { configurable: true, value: 500 },
        scrollHeight: { configurable: true, value: 1080 },
        scrollTop: { configurable: true, value: 580 },
      });
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(getCombinedOperations).toHaveBeenCalledTimes(2);
        expect(screen.getAllByTestId("operation-tile-transaction")).toHaveLength(3);
      });
    });
  });
});
