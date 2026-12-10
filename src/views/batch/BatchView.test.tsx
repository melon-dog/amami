import {
  type EstimatedAccountOperations,
  type Operation,
  estimate,
  makeAccountOperations,
  mockImplicitAccount,
  mockMultisigAccount,
  mockTezOperation,
} from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore, mockToast } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { CustomError } from "@amami/utils";
import { OpKind, type OperationContentsAndResult } from "@taquito/rpc";
import { TezosOperationError } from "@taquito/taquito";

import { BatchView } from "./BatchView";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../mocks/testUtils";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
}));

let store: AmamiStore;

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => {
    resolve = res;
  });

  return { promise, resolve };
};

beforeEach(() => {
  store = makeStore();
});

describe("<BatchView />", () => {
  test("header", () => {
    const operations = makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
      mockTezOperation(0),
    ]);
    render(<BatchView operations={operations} />, { store });

    const header = screen.getByTestId("header");
    expect(header).toBeInTheDocument();
    expect(within(header).getByTestId("right-header")).toBeInTheDocument();
  });

  test("body", () => {
    const operations = makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
      mockTezOperation(0),
      mockTezOperation(0),
      mockTezOperation(0),
    ]);
    render(<BatchView operations={operations} />, { store });

    expect(screen.getAllByTestId("operation").length).toEqual(3);
  });

  describe("footer", () => {
    it("is hidden until there are > 9 operations", () => {
      const operations = makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
        mockTezOperation(0),
      ]);
      render(<BatchView operations={operations} />, { store });

      expect(screen.queryByTestId("footer")).not.toBeInTheDocument();
    });

    it("shows up when there are too many operations", () => {
      const ops: Operation[] = [];
      for (let i = 0; i < 10; i++) {
        ops.push(mockTezOperation(i));
      }
      const operations = makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), ops);
      render(<BatchView operations={operations} />, { store });

      const footer = screen.getByTestId("footer");
      expect(within(footer).getByTestId("right-header")).toBeInTheDocument();
    });
  });

  describe("estimation statuses", () => {
    const operations = makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
      mockTezOperation(0),
      mockTezOperation(1),
      mockTezOperation(2),
    ]);

    it("is hidden until we run the estimation", () => {
      render(<BatchView operations={operations} />, { store });

      expect(screen.queryByTestId("estimation-status")).not.toBeInTheDocument();
    });

    it("doesn't show up if the estimation fails with an unknown error", async () => {
      const user = userEvent.setup();
      vi.mocked(estimate).mockRejectedValue(new CustomError("something went wrong"));

      render(<BatchView operations={operations} />, { store });

      await act(() => user.click(screen.getByRole("button", { name: "Submit Batch" })));

      expect(mockToast).toHaveBeenCalledWith({
        description: "something went wrong",
        status: "error",
        isClosable: true,
      });
      expect(screen.queryByTestId("estimation-status")).not.toBeInTheDocument();
    });

    it.each(["with", "w/o"])(
      "renders each operation's status accordingly %s reveal",
      async withReveal => {
        const user = userEvent.setup();
        const operationEstimationResults = [
          {
            kind: OpKind.TRANSACTION,
            metadata: { operation_result: { status: "backtracked" } },
          } as OperationContentsAndResult,
          {
            kind: OpKind.TRANSACTION,
            metadata: { operation_result: { status: "failed" } },
          } as OperationContentsAndResult,
          {
            kind: OpKind.TRANSACTION,
            metadata: { operation_result: { status: "skipped" } },
          } as OperationContentsAndResult,
        ];

        if (withReveal === "with") {
          operationEstimationResults.unshift({
            kind: OpKind.REVEAL,
            metadata: { operation_result: { status: "backtracked" } },
          } as OperationContentsAndResult);
        }

        vi.mocked(estimate).mockRejectedValue(
          new TezosOperationError([{ kind: "error", id: "id" }], "", operationEstimationResults)
        );

        render(<BatchView operations={operations} />, { store });

        await act(() => user.click(screen.getByRole("button", { name: "Submit Batch" })));

        const estimationStatuses = screen.getAllByTestId("estimation-status");
        expect(estimationStatuses.length).toEqual(3);
        expect(estimationStatuses[0]).toHaveTextContent(/^Estimated$/);
        expect(estimationStatuses[1]).toHaveTextContent("Failed");
        expect(estimationStatuses[2]).toHaveTextContent("Not Estimated");
      }
    );

    it("maps the reveal status correctly for multisig proposals", async () => {
      const user = userEvent.setup();
      const multisigOperations = makeAccountOperations(
        mockMultisigAccount(0),
        mockImplicitAccount(0),
        [mockTezOperation(0), mockTezOperation(1)]
      );
      const operationEstimationResults = [
        {
          kind: OpKind.REVEAL,
          metadata: { operation_result: { status: "backtracked" } },
        } as OperationContentsAndResult,
        {
          kind: OpKind.TRANSACTION,
          metadata: { operation_result: { status: "failed" } },
        } as OperationContentsAndResult,
      ];

      vi.mocked(estimate).mockRejectedValue(
        new TezosOperationError([{ kind: "error", id: "id" }], "", operationEstimationResults)
      );

      render(<BatchView operations={multisigOperations} />, { store });

      await act(() => user.click(screen.getByRole("button", { name: "Propose Batch" })));

      const estimationStatuses = screen.getAllByTestId("estimation-status");
      expect(estimationStatuses).toHaveLength(1);
      expect(estimationStatuses[0]).toHaveTextContent("Failed");
    });

    it("renders successful estimation statuses on a successful batch estimation", async () => {
      const user = userEvent.setup();
      addTestAccount(store, mockImplicitAccount(0));
      vi.mocked(estimate).mockResolvedValueOnce({
        type: "implicit",
        operations: [],
        sender: mockImplicitAccount(0),
        signer: mockImplicitAccount(0),
        estimates: [executeParams()],
      });

      render(<BatchView operations={operations} />, { store });

      await act(() => user.click(screen.getByRole("button", { name: "Submit Batch" })));

      const estimationStatuses = screen.getAllByTestId("estimation-status");
      expect(estimationStatuses.length).toEqual(3);
      expect(estimationStatuses[0]).toHaveTextContent(/^Estimated$/);
      expect(estimationStatuses[1]).toHaveTextContent(/^Estimated$/);
      expect(estimationStatuses[2]).toHaveTextContent(/^Estimated$/);
    });
  });

  describe("estimation race", () => {
    const initial = makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
      mockTezOperation(0),
      mockTezOperation(1),
    ]);
    const changed = makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
      mockTezOperation(0),
    ]);
    const error =
      "The batch changed while it was being estimated. Please review it and try again.";

    it("disables batch editing while the estimation is in progress", async () => {
      const user = userEvent.setup();
      vi.mocked(estimate).mockReturnValue(
        new Promise<EstimatedAccountOperations>(() => { })
      );

      render(<BatchView operations={initial} />, { store });
      await act(() => user.click(screen.getByRole("button", { name: "Submit Batch" })));

      expect(screen.getByTestId("remove-batch")).toBeDisabled();
      screen.getAllByRole("button", { name: "Remove" }).forEach(button => {
        expect(button).toBeDisabled();
      });
    });

    it("does not open the sign page if the batch changed during estimation", async () => {
      const user = userEvent.setup();
      const pending = deferred<EstimatedAccountOperations>();
      vi.mocked(estimate).mockReturnValue(pending.promise);

      const { rerender } = render(<BatchView operations={initial} />, { store });
      await act(() => user.click(screen.getByRole("button", { name: "Submit Batch" })));

      rerender(<BatchView operations={changed} />);
      await act(async () => {
        pending.resolve({ ...initial, estimates: [executeParams()] });
      });

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith(
          expect.objectContaining({ description: error })
        )
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("does not open the sign page if the batch is removed during estimation", async () => {
      const user = userEvent.setup();
      const pending = deferred<EstimatedAccountOperations>();
      vi.mocked(estimate).mockReturnValue(pending.promise);

      const { unmount } = render(<BatchView operations={initial} />, { store });
      await act(() => user.click(screen.getByRole("button", { name: "Submit Batch" })));
      unmount();

      await act(async () => {
        pending.resolve({ ...initial, estimates: [executeParams()] });
      });

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith(
          expect.objectContaining({ description: error })
        )
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });
  });
});
