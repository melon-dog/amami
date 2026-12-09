import { GeneratedSocialPassphrase } from "./GeneratedSocialPassphrase";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

const passphrase = "alpha bravo charlie delta echo foxtrot golf hotel";

describe("<GeneratedSocialPassphrase />", () => {
  it("shows the generated words and requires all checkboxes", async () => {
    const onContinue = vi.fn();
    const user = userEvent.setup();
    render(<GeneratedSocialPassphrase onContinue={onContinue} passphrase={passphrase} />);

    passphrase.split(" ").forEach((word, index) => {
      expect(screen.getByTestId(`social-passphrase-word-${index}`)).toHaveTextContent(word);
    });

    const continueButton = screen.getByRole("button", { name: "Continue" });
    expect(continueButton).toBeDisabled();

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(4);

    for (const checkbox of checkboxes) {
      await act(() => user.click(checkbox));
    }

    expect(continueButton).toBeEnabled();
    await act(() => user.click(continueButton));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
