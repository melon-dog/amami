import { mnemonic1 } from "@amami/test-utils";
import { defaultDerivationPathTemplate } from "@amami/tezos";

import { VerifySocialPassphrase } from "./VerifySocialPassphrase";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStep = vi.fn();
const social = {
  provider: "google" as const,
  socialId: "google-user-id",
  socialPassphrase: "my social passphrase",
  label: "Google",
};
const account = { type: "mnemonic" as const, mnemonic: mnemonic1, social };

const fixture = () => <VerifySocialPassphrase account={account} goToStep={goToStep} />;

describe("<VerifySocialPassphrase />", () => {
  beforeEach(() => {
    goToStep.mockClear();
  });

  it("rejects a passphrase that does not match", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.type(screen.getByPlaceholderText("Enter your social passphrase"), "wrong"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    expect(screen.getByText("The passphrase doesn't match. Please try again.")).toBeVisible();
    expect(goToStep).not.toHaveBeenCalled();
  });

  it("continues to the master password step on a matching passphrase", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() =>
      user.type(
        screen.getByPlaceholderText("Enter your social passphrase"),
        social.socialPassphrase
      )
    );
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    expect(goToStep).toHaveBeenCalledWith({
      type: "masterPassword",
      account: {
        type: "mnemonic",
        mnemonic: mnemonic1,
        label: social.label,
        derivationPathTemplate: defaultDerivationPathTemplate,
        social,
      },
    });
  });
});
