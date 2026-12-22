import { makeAccountOperations, mockImplicitAccount, mockMnemonicAccount } from "@amami/core";
import { addTestAccount, makeStore, networksActions } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { MAINNET, SHADOWNET, TEZ, mockImplicitAddress } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { SignPage } from "./SignPage";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";
import { type SignPageProps } from "../utils";

const estimateWithKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("../../../hooks/useEstimateAccountOperations", () => ({
  useEstimateAccountOperations: () => estimateWithKeyringMock,
}));

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => {
    resolve = res;
  });
  return { promise, resolve };
};

const fixture = (props: SignPageProps) => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <SignPage {...props} />
    </Portal>
  </Dialog.Root>
);

describe("<SignPage />", () => {
  describe("fee", () => {
    it("displays the fee in tez", async () => {
      const store = makeStore();
      addTestAccount(store, mockMnemonicAccount(0));
      const props: SignPageProps = {
        operations: {
          ...makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
            {
              type: "tez",
              amount: "1000000",
              recipient: mockImplicitAddress(1),
            },
          ]),
          estimates: [executeParams({ fee: 1234567 })],
          network: SHADOWNET,
          chainId: "NetX",
        },
        mode: "single",
        data: undefined,
      };
      store.dispatch(networksActions.setCurrent(MAINNET));
      render(fixture(props), { store });

      await waitFor(() => expect(screen.getByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`));
      expect(screen.getByTestId("network")).toHaveTextContent("Shadownet");
    });

    it("re-estimates the fee when the signing key changes", async () => {
      const store = makeStore();
      const validPk =
        "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
      const statefulAccount = {
        ...mockMnemonicAccount(0),
        pk: validPk,
        keyring: {
          keys: [
            {
              name: "default",
              scheme: "ed25519" as const,
              publicKey: validPk,
            },
            {
              name: "backup",
              scheme: "slh-dsa-sha2-128s" as const,
              publicKey: validPk,
            },
            {
              name: "rescue_key",
              scheme: "slh-dsa-sha2-128s" as const,
              publicKey: validPk,
            },
          ],
        },
      };
      addTestAccount(store, statefulAccount);
      const initialOperations = {
        ...makeAccountOperations(statefulAccount, statefulAccount, [
          {
            type: "tez" as const,
            amount: "1000000",
            recipient: mockImplicitAddress(1),
          },
        ]),
        estimates: [executeParams({ fee: 1000000 })],
        network: SHADOWNET,
        chainId: "NetX",
      };
      const estimate = deferred<any>();
      estimateWithKeyringMock.mockReturnValue(estimate.promise);
      const user = userEvent.setup();
      render(
        fixture({
          operations: initialOperations,
          mode: "single",
          data: undefined,
        }),
        { store }
      );

      expect(await screen.findByTestId("fee")).toHaveTextContent(`1 ${TEZ}`);
      await act(() =>
        user.click(screen.getByTestId("vienna-key-advanced-toggle"))
      );
      await act(() =>
        user.click(screen.getByTestId("vienna-key-select-input"))
      );
      await act(() => user.click(screen.getByText("backup (slh-dsa-sha2-128s)")));

      await waitFor(() => expect(estimateWithKeyringMock).toHaveBeenCalledTimes(1));
      expect(screen.getByTestId("fee-loading")).toBeInTheDocument();
      expect(screen.queryByTestId("fee")).not.toBeInTheDocument();

      await act(async () =>
        estimate.resolve({
          ...initialOperations,
          estimates: [executeParams({ fee: 2345678 })],
          signingKey: { keyName: "backup", scheme: "slh-dsa-sha2-128s" },
        })
      );

      await waitFor(() =>
        expect(screen.getByTestId("fee")).toHaveTextContent(`2.345678 ${TEZ}`)
      );
      expect(screen.queryByTestId("fee-loading")).not.toBeInTheDocument();
      expect(estimateWithKeyringMock).toHaveBeenCalledWith(
        expect.objectContaining({ signer: expect.objectContaining({ keyring: expect.anything() }) }),
        SHADOWNET,
        { signingKey: { keyName: "backup", scheme: "slh-dsa-sha2-128s" } }
      );
    });

    it("ignores stale re-estimates when the signing key changes again", async () => {
      const store = makeStore();
      const validPk =
        "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
      const statefulAccount = {
        ...mockMnemonicAccount(0),
        pk: validPk,
        keyring: {
          keys: [
            {
              name: "default",
              scheme: "ed25519" as const,
              publicKey: validPk,
            },
            {
              name: "backup",
              scheme: "slh-dsa-sha2-128s" as const,
              publicKey: validPk,
            },
            {
              name: "third",
              scheme: "ml-dsa-44" as const,
              publicKey: validPk,
            },
            {
              name: "rescue_key",
              scheme: "slh-dsa-sha2-128s" as const,
              publicKey: validPk,
            },
          ],
        },
      };
      addTestAccount(store, statefulAccount);
      const initialOperations = {
        ...makeAccountOperations(statefulAccount, statefulAccount, [
          {
            type: "tez" as const,
            amount: "1000000",
            recipient: mockImplicitAddress(1),
          },
        ]),
        estimates: [executeParams({ fee: 1000000 })],
        network: SHADOWNET,
        chainId: "NetX",
      };
      const first = deferred<any>();
      const second = deferred<any>();
      estimateWithKeyringMock
        .mockImplementationOnce(() => first.promise)
        .mockImplementationOnce(() => second.promise);
      const user = userEvent.setup();
      render(
        fixture({
          operations: initialOperations,
          mode: "single",
          data: undefined,
        }),
        { store }
      );

      expect(await screen.findByTestId("fee")).toHaveTextContent(`1 ${TEZ}`);
      await act(() =>
        user.click(screen.getByTestId("vienna-key-advanced-toggle"))
      );
      await act(() =>
        user.click(screen.getByTestId("vienna-key-select-input"))
      );
      await act(() => user.click(screen.getByText("backup (slh-dsa-sha2-128s)")));
      await waitFor(() => expect(estimateWithKeyringMock).toHaveBeenCalledTimes(1));
      await act(() =>
        user.click(screen.getByTestId("vienna-key-select-input"))
      );
      await act(() => user.click(screen.getByText("third (ml-dsa-44)")));
      await waitFor(() => expect(estimateWithKeyringMock).toHaveBeenCalledTimes(2));
      expect(screen.getByTestId("fee-loading")).toBeInTheDocument();

      await act(async () =>
        first.resolve({
          ...initialOperations,
          estimates: [executeParams({ fee: 2000000 })],
          signingKey: { keyName: "backup", scheme: "slh-dsa-sha2-128s" },
        })
      );
      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.queryByTestId("fee")).not.toBeInTheDocument();
      expect(screen.getByTestId("fee-loading")).toBeInTheDocument();

      await act(async () =>
        second.resolve({
          ...initialOperations,
          estimates: [executeParams({ fee: 3000000 })],
          signingKey: { keyName: "third", scheme: "ml-dsa-44" },
        })
      );
      await waitFor(() =>
        expect(screen.getByTestId("fee")).toHaveTextContent(`3 ${TEZ}`)
      );
      expect(screen.queryByTestId("fee-loading")).not.toBeInTheDocument();
      expect(estimateWithKeyringMock).toHaveBeenLastCalledWith(
        expect.anything(),
        SHADOWNET,
        { signingKey: { keyName: "third", scheme: "ml-dsa-44" } }
      );
    });
  });
});
