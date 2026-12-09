import { ExistingSocialPassphrase } from "./ExistingSocialPassphrase";
import { act, render, screen, userEvent, waitFor, within } from "../../mocks/testUtils";

const passphrase = "abandon ability able about above absent absorb abstract absurd abuse";

const getWordInputs = () =>
  within(screen.getByTestId("social-passphrase-words")).getAllByTestId("mnemonic-input");

const typePassphrase = async (
  user: ReturnType<typeof userEvent.setup>,
  value: string,
  wordsToType = 10
) => {
  const words = value.split(" ");
  const inputs = getWordInputs();

  for (let index = 0; index < wordsToType; index += 1) {
    await act(() => user.type(inputs[index], words[index]));
  }
  await act(() => user.tab());
};

describe("<ExistingSocialPassphrase />", () => {
  it("disables recovery until all ten words are filled", async () => {
    const user = userEvent.setup();
    render(<ExistingSocialPassphrase onSubmit={vi.fn()} />);

    await typePassphrase(user, passphrase, 9);

    expect(screen.getByRole("button", { name: "Recover accounts" })).toBeDisabled();
  });

  it("rejects words outside the BIP39 wordlist", async () => {
    const user = userEvent.setup();
    render(<ExistingSocialPassphrase onSubmit={vi.fn()} />);

    await typePassphrase(user, passphrase.replace("abuse", "notaword"));

    expect(screen.getByRole("button", { name: "Recover accounts" })).toBeDisabled();
  });

  it("submits the passphrase", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ExistingSocialPassphrase onSubmit={onSubmit} />);

    await typePassphrase(user, passphrase);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Recover accounts" })).toBeEnabled()
    );
    await act(() => user.click(screen.getByRole("button", { name: "Recover accounts" })));

    expect(onSubmit).toHaveBeenCalledWith({ passphrase, password: undefined });
  });

  it("submits the master password when required", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ExistingSocialPassphrase onSubmit={onSubmit} requireMasterPassword />);

    await act(() =>
      user.type(screen.getByPlaceholderText("Enter your master password"), "master-password")
    );
    await typePassphrase(user, passphrase);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Recover accounts" })).toBeEnabled()
    );
    await act(() => user.click(screen.getByRole("button", { name: "Recover accounts" })));

    expect(onSubmit).toHaveBeenCalledWith({ passphrase, password: "master-password" });
  });

  it("fills the words when the passphrase is pasted", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ExistingSocialPassphrase onSubmit={onSubmit} />);

    await act(() => user.click(getWordInputs()[0]));
    await act(() => user.paste(passphrase));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Recover accounts" })).toBeEnabled()
    );
    await act(() => user.click(screen.getByRole("button", { name: "Recover accounts" })));

    expect(onSubmit).toHaveBeenCalledWith({ passphrase, password: undefined });
  });
});
