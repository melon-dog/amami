import { SocialPassphraseSetup } from "./SocialPassphraseSetup";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const { onboardMock } = vi.hoisted(() => ({ onboardMock: vi.fn() }));

vi.mock("../useSocialOnboarding", () => ({
  useSocialOnboarding: () => ({ isLoading: false, onboard: onboardMock }),
}));

describe("<SocialPassphraseSetup />", () => {
  beforeEach(() => {
    onboardMock.mockReset();
  });

  it("shows the generated passphrase and sends it to the onboarding", async () => {
    const user = userEvent.setup();
    render(<SocialPassphraseSetup goToStep={vi.fn()} provider="google" />);

    const words = Array.from({ length: 10 }, (_, index) =>
      screen.getByTestId(`social-passphrase-word-${index}`).textContent
    ).join(" ");

    for (const checkbox of screen.getAllByRole("checkbox")) {
      await act(() => user.click(checkbox));
    }

    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    expect(onboardMock).toHaveBeenCalledWith(words);
  });

  it("reuses the passphrase generated for the onboarding step", () => {
    const passphrase = "one two three four five six seven eight nine ten";
    render(<SocialPassphraseSetup goToStep={vi.fn()} passphrase={passphrase} provider="google" />);

    passphrase.split(" ").forEach((word, index) => {
      expect(screen.getByTestId(`social-passphrase-word-${index}`)).toHaveTextContent(word);
    });
  });

  it("recovers accounts with an existing passphrase", async () => {
    const passphrase = "one two three four five six seven eight nine ten";
    const user = userEvent.setup();
    render(<SocialPassphraseSetup goToStep={vi.fn()} provider="google" />);

    await act(() =>
      user.click(screen.getByRole("button", { name: "I already have a social passphrase" }))
    );

    expect(screen.getByText("Recover Social Accounts")).toBeInTheDocument();
    await act(() =>
      user.type(screen.getByPlaceholderText("Enter your 10-word social passphrase"), passphrase)
    );
    await act(() => user.click(screen.getByRole("button", { name: "Recover accounts" })));

    expect(onboardMock).toHaveBeenCalledWith(passphrase);
  });
});
