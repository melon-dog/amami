import { AccountType } from "./AccountType";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();
const account = {
  mnemonic: "test mnemonic",
  label: "Address 1",
  mode: "create" as const,
};

const fixture = () => <AccountType account={account} goToStep={goToStepMock} />;

beforeEach(() => {
  goToStepMock.mockClear();
});

describe("<AccountType />", () => {
  test("asks for the account type instead of repeating Create Account", () => {
    render(fixture());

    expect(screen.getByRole("heading", { name: "Choose Account Type" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Create Account" })).not.toBeInTheDocument();
  });

  test("renders the post-quantum option first with the quantum icon", () => {
    render(fixture());

    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveTextContent("Post-quantum tza account");
    expect(buttons[1]).toHaveTextContent("Classic account");
    expect(screen.getByTestId("quantum-icon")).toBeInTheDocument();
  });

  test("explains that a classic account should be upgraded later", () => {
    render(fixture());

    expect(
      screen.getByText(/should be upgraded to a stateful account/)
    ).toBeInTheDocument();
  });

  test("Classic account continues to the derivation path", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.click(screen.getByTestId("create-classic-account")));

    expect(goToStepMock).toHaveBeenCalledWith({
      type: "derivationPath",
      account: {
        type: "mnemonic",
        mnemonic: account.mnemonic,
        label: account.label,
      },
    });
  });

  test("Post-quantum tza account imports an existing one in restore mode", async () => {
    const user = userEvent.setup();
    render(
      <AccountType
        account={{ ...account, mode: "restore" }}
        goToStep={goToStepMock}
      />
    );

    await act(() => user.click(screen.getByTestId("create-tza-address-button")));

    expect(goToStepMock).toHaveBeenCalledWith({
      type: "importTzaAccount",
      account: { mnemonic: account.mnemonic, label: account.label },
    });
  });

  test("Post-quantum tza account derives its keyring", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.click(screen.getByTestId("create-tza-address-button")));

    expect(goToStepMock).toHaveBeenCalledWith({
      type: "deriveTzaAccount",
      account: { mnemonic: account.mnemonic, label: account.label },
    });
  });
});
