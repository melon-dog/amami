import {
  makeAccountOperations,
  mockContractOrigination,
  mockImplicitAccount,
  mockMnemonicAccount,
} from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { TEZ, mockImplicitAddress } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { type FormValues } from "./FormValues";
import { SignTransactionFormPage } from "./SignTransactionFormPage";
import { act, fireEvent, render, screen, waitFor } from "../../../mocks/testUtils";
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

const fixture = (props: SignPageProps<FormValues>) => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <SignTransactionFormPage {...props} />
    </Portal>
  </Dialog.Root>
);

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, mockMnemonicAccount(0));
});

const props: SignPageProps<FormValues> = {
  operations: {
    ...makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
      mockContractOrigination(0),
    ]),
    estimates: [executeParams({ fee: 1234567 })],
  },
  mode: "single",
  data: {
    name: "Contract name",
    sender: mockImplicitAddress(0).pkh,
    signers: [{ val: mockImplicitAddress(0).pkh }, { val: mockImplicitAddress(1).pkh }],
    threshold: 1,
  },
};

describe("<SignPage />", () => {
  it("has a title", async () => {
    render(fixture(props), { store });

    await waitFor(() =>
      expect(screen.getByTestId("sign-page-header")).toHaveTextContent("Review & Submit")
    );
  });

  it("has a subtitle", async () => {
    render(fixture(props), { store });

    await screen.findByText("Please review the details and then continue to submit contract.");
  });

  it("displays the contract name", async () => {
    render(fixture(props), { store });

    await waitFor(() =>
      expect(screen.getByTestId("contract-name")).toHaveTextContent("Contract name")
    );
  });

  it("displays the approvers", async () => {
    render(fixture(props), { store });

    await waitFor(() => {
      props.data.signers.forEach(signer => {
        expect(screen.getByTestId(`approver-${signer.val}`)).toBeInTheDocument();
      });
    });
  });

  it("displays the threshold", async () => {
    render(fixture(props), { store });

    await waitFor(() => {
      expect(screen.getByTestId("threshold")).toHaveTextContent("No. of approvals:");
    });

    expect(screen.getByTestId("threshold")).toHaveTextContent("1 out of 2");
  });

  it("displays the fee in tez", async () => {
    render(fixture(props), { store });

    await waitFor(() => expect(screen.getByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`));
  });

  it("shows a spinner while re-estimating after changing the creation fee payer", async () => {
    addTestAccount(store, mockMnemonicAccount(1));
    const estimate = deferred<any>();
    estimateWithKeyringMock.mockReturnValue(estimate.promise);

    render(fixture(props), { store });

    expect(await screen.findByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`);
    fireEvent.click(screen.getByTestId(`selected-address-tile-${mockImplicitAddress(0).pkh}`));
    fireEvent.mouseDown(screen.getByTestId(`suggestion-${mockImplicitAddress(1).pkh}`));

    await waitFor(() => expect(estimateWithKeyringMock).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId("fee-loading")).toBeInTheDocument();
    expect(screen.queryByTestId("fee")).not.toBeInTheDocument();

    await act(async () =>
      estimate.resolve({
        ...props.operations,
        estimates: [executeParams({ fee: 2345678 })],
      })
    );

    await waitFor(() =>
      expect(screen.getByTestId("fee")).toHaveTextContent(`2.345678 ${TEZ}`)
    );
    expect(screen.queryByTestId("fee-loading")).not.toBeInTheDocument();
  });

  // TODO: test creating multisig on sign

  // TODO: test updating Creation Fee Payer
});
