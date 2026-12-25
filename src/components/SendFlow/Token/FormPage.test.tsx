import {
  type FA2TokenBalance,
  estimate,
  makeAccountOperations,
  mockFA2Token,
  mockFA2TokenRaw,
  mockImplicitAccount,
  mockMnemonicAccount,
} from "@amami/core";
import { type AmamiStore, addTestAccount, assetsActions, makeStore, mockToast } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { parseContractPkh } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { truncateHash } from "../../HashText";
import { FormPage, type FormValues } from "./FormPage";
import { SignPage } from "./SignPage";
import {
  act,
  dynamicModalContextMock,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";
import { type FormPagePropsWithSender } from "../utils";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
}));

const mockAccount = mockMnemonicAccount(0);
const mockTokenRaw = mockFA2TokenRaw(0, mockAccount.address.pkh);
const mockToken = mockFA2Token(0, mockAccount);
const fixture = (
  props: FormPagePropsWithSender<FormValues>,
  token: FA2TokenBalance = mockToken
) => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <FormPage {...props} token={token} />
    </Portal>
  </Dialog.Root>
);

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<FormPage />", () => {
  describe("default values", () => {
    it("renders a form with a prefilled sender", () => {
      render(fixture({ sender: mockImplicitAccount(1) }), { store });

      expect(screen.getByTestId("account-selector-sender")).toHaveTextContent(
        truncateHash(mockImplicitAccount(1).address.pkh)
      );
    });

    it("renders a form with default form values", async () => {
      render(
        fixture({
          sender: mockAccount,
          form: {
            sender: mockAccount.address.pkh,
            prettyAmount: "1",
            recipient: mockImplicitAccount(1).address.pkh,
          },
        }),
        { store }
      );

      await waitFor(() =>
        expect(screen.getByTestId("account-selector-input-sender")).toHaveValue(mockAccount.address.pkh)
      );
      expect(screen.getByTestId("real-address-input-recipient")).toHaveValue(
        mockImplicitAccount(1).address.pkh
      );
      expect(screen.getByLabelText("Amount")).toHaveValue(1);
    });
  });

  describe("token", () => {
    it("displays the correct token symbol", async () => {
      render(
        fixture({
          sender: mockAccount,
        }),
        { store }
      );

      await waitFor(() =>
        expect(screen.getByTestId("token-symbol")).toHaveTextContent(
          mockToken.metadata?.symbol as string
        )
      );
    });
  });

  describe("validation", () => {
    describe("To", () => {
      it("is required", async () => {
        render(
          fixture({
            sender: mockAccount,
          }),
          { store }
        );

        fireEvent.blur(screen.getByLabelText("To"));
        await waitFor(() =>
          expect(screen.getByTestId("recipient-error")).toHaveTextContent(
            "Invalid address or contact"
          )
        );
      });

      it("allows only valid addresses", async () => {
        render(
          fixture({
            sender: mockAccount,
          }),
          { store }
        );

        fireEvent.change(screen.getByLabelText("To"), {
          target: { value: "invalid" },
        });
        await waitFor(() =>
          expect(screen.getByTestId("recipient-error")).toHaveTextContent(
            "Invalid address or contact"
          )
        );

        fireEvent.change(screen.getByLabelText("To"), {
          target: { value: mockAccount.address.pkh },
        });

        await waitFor(() =>
          expect(screen.queryByTestId("recipient-error")).not.toBeInTheDocument()
        );
      });
    });

    describe("amount", () => {
      it("doesn't allow values above the token balance", async () => {
        render(
          fixture(
            {
              sender: mockAccount,
            },
            mockFA2Token(1, mockAccount, 5, 0)
          ),
          { store }
        );
        fireEvent.change(screen.getByLabelText("Amount"), {
          target: { value: "7" },
        });
        fireEvent.blur(screen.getByLabelText("Amount"));
        await waitFor(() =>
          expect(screen.getByTestId("amount-error")).toHaveTextContent("Max amount is 5")
        );
      });

      it("doesn't allow values above the token balance with decimals", async () => {
        render(
          fixture(
            {
              sender: mockAccount,
            },
            mockFA2Token(1, mockAccount, 1234)
          ),
          { store }
        );
        fireEvent.change(screen.getByLabelText("Amount"), {
          target: { value: "0.1235" },
        });
        fireEvent.blur(screen.getByLabelText("Amount"));
        await waitFor(() =>
          expect(screen.getByTestId("amount-error")).toHaveTextContent("Max amount is 0.1234")
        );
      });

      it("doesn't allow values above a balance formatted with commas", async () => {
        render(
          fixture(
            {
              sender: mockAccount,
            },
            mockFA2Token(1, mockAccount, 12_340_000)
          ),
          { store }
        );
        fireEvent.change(screen.getByLabelText("Amount"), {
          target: { value: "1235" },
        });
        fireEvent.blur(screen.getByLabelText("Amount"));
        await waitFor(() =>
          expect(screen.getByTestId("amount-error")).toHaveTextContent("Max amount is 1,234")
        );
      });

      it("doesn't allow values with more decmial places", async () => {
        const decimals = 2;
        render(
          fixture(
            {
              sender: mockAccount,
            },
            mockFA2Token(1, mockAccount, 1, decimals)
          ),
          { store }
        );
        fireEvent.change(screen.getByLabelText("Amount"), {
          target: { value: "0.00007" },
        });
        fireEvent.blur(screen.getByLabelText("Amount"));
        await waitFor(() =>
          expect(screen.getByTestId("amount-error")).toHaveTextContent(
            `Please enter a value with up to ${decimals} decimal places`
          )
        );
      });
    });

    describe("single transaction", () => {
      it("opens a sign page if estimation succeeds", async () => {
        const user = userEvent.setup();
        addTestAccount(store, mockAccount);
        store.dispatch(assetsActions.updateTokenBalance([mockTokenRaw]));
        const sender = mockAccount;
        render(
          fixture(
            {
              sender,
              form: {
                sender: sender.address.pkh,
                recipient: mockImplicitAccount(1).address.pkh,
                prettyAmount: "1",
              },
            },
            mockFA2Token(0, mockAccount, 2, 0)
          ),
          { store }
        );
        const submitButton = screen.getByText("Preview");
        await waitFor(() => expect(submitButton).toBeEnabled());

        const operations = {
          ...makeAccountOperations(sender, mockAccount, [
            {
              type: "fa2",
              amount: "1",
              sender: sender.address,
              recipient: mockImplicitAccount(1).address,
              contract: parseContractPkh(mockToken.contract),
              tokenId: mockToken.tokenId,
            },
          ]),
          estimates: [executeParams()],
        };

        vi.mocked(estimate).mockResolvedValueOnce(operations);

        await act(() => user.click(submitButton));

        expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
          <SignPage
            data={{ token: mockFA2Token(0, mockAccount, 2, 0) }}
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
});
