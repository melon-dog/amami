import {
  estimate,
  makeAccountOperations,
  mockImplicitAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccounts,
  assetsActions,
  makeStore,
  mockToast,
} from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { mockImplicitAddress } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { Dialog, Portal } from "@amami/components";

import { truncateHash } from "../../HashText";
import { FormPage, type FormValues } from "./FormPage";
import { SignPage } from "./SignPage";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";
import { type FormPagePropsWithSender } from "../utils";

const fixture = (props: FormPagePropsWithSender<FormValues>) => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <FormPage {...props} />
    </Portal>
  </Dialog.Root>
);

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
}));

describe("<Form />", () => {
  describe("default values", () => {
    it("renders a form with a prefilled sender", () => {
      render(fixture({ sender: mockImplicitAccount(0) }), { store });

      expect(screen.getByTestId("account-selector-sender")).toHaveTextContent(
        truncateHash(mockImplicitAccount(0).address.pkh)
      );
    });

    it("shows address tile for baker", () => {
      const sender = mockImplicitAccount(0);
      const baker = mockImplicitAccount(1);
      store.dispatch(
        assetsActions.updateBakers([
          { address: baker.address.pkh, name: "baker1", stakingBalance: 1 },
        ])
      );

      render(
        fixture({
          sender: sender,
          form: {
            sender: sender.address.pkh,
            baker: baker.address.pkh,
          },
        }),
        { store }
      );

      expect(screen.getAllByTestId("address-tile")[0]).toHaveTextContent("baker1");
    });
  });

  describe("single transaction", () => {
    beforeEach(() => {
      addTestAccounts(store, [mockMnemonicAccount(0), mockMultisigAccount(0)]);
    });

    it("shows a toast if estimation fails", async () => {
      const user = userEvent.setup();
      render(
        fixture({
          sender: mockImplicitAccount(0),
          form: {
            sender: mockImplicitAccount(0).address.pkh,
            baker: mockImplicitAccount(1).address.pkh,
          },
        }),
        { store }
      );

      const estimateMock = vi.mocked(estimate);
      estimateMock.mockRejectedValue(new CustomError("Some error occurred"));

      const submitButton = screen.getByText("Preview");
      await waitFor(() => expect(submitButton).toBeEnabled());
      await act(() => user.click(submitButton));

      expect(estimateMock).toHaveBeenCalledTimes(1);
      expect(mockToast).toHaveBeenCalledWith({
        description: "Some error occurred",
        status: "error",
        isClosable: true,
      });
    });

    it("opens a sign page if estimation succeeds", async () => {
      const user = userEvent.setup();
      const sender = mockImplicitAccount(0);
      render(
        fixture({
          sender: sender,
          form: {
            sender: sender.address.pkh,
            baker: mockImplicitAddress(2).pkh,
          },
        }),
        { store }
      );
      const submitButton = screen.getByText("Preview");
      await waitFor(() => expect(submitButton).toBeEnabled());

      const operations = {
        ...makeAccountOperations(sender, sender, [
          {
            type: "undelegation",
            sender: sender.address,
          },
        ]),
        estimates: [executeParams()],
      };

      vi.mocked(estimate).mockResolvedValueOnce(operations);

      await act(() => user.click(submitButton));

      expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
        <SignPage
          data={undefined}
          goBack={expect.any(Function)}
          mode="single"
          operations={operations}
        />,
        { size: "sm" }
      );
      expect(mockToast).not.toHaveBeenCalled();
    });
  });
});
