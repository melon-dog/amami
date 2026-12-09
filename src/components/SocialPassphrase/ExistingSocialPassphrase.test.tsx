import { ExistingSocialPassphrase } from "./ExistingSocialPassphrase";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

const passphrase = "one two three four five six seven eight nine ten";

describe("<ExistingSocialPassphrase />", () => {
  it("rejects a passphrase that does not have ten words", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ExistingSocialPassphrase onSubmit={onSubmit} />);

    await act(() =>
      user.type(screen.getByPlaceholderText("Enter your 10-word social passphrase"), "one two")
    );
    await act(() => user.click(screen.getByRole("button", { name: "Recover accounts" })));

    expect(screen.getByText("Enter all 10 words of your social passphrase")).toBeVisible();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits the normalized passphrase", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ExistingSocialPassphrase onSubmit={onSubmit} />);

    await act(() =>
      user.type(
        screen.getByPlaceholderText("Enter your 10-word social passphrase"),
        `  ${passphrase.replaceAll(" ", "   ")}  `
      )
    );
    await act(() => user.click(screen.getByRole("button", { name: "Recover accounts" })));

    expect(onSubmit).toHaveBeenCalledWith({ passphrase, password: undefined });
  });

  it("asks for the master password when required", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ExistingSocialPassphrase onSubmit={onSubmit} requireMasterPassword />);

    await act(() =>
      user.type(screen.getByPlaceholderText("Enter your master password"), "master-password")
    );
    await act(() =>
      user.type(screen.getByPlaceholderText("Enter your 10-word social passphrase"), passphrase)
    );
    await act(() => user.click(screen.getByRole("button", { name: "Recover accounts" })));

    expect(onSubmit).toHaveBeenCalledWith({ passphrase, password: "master-password" });
  });
});
