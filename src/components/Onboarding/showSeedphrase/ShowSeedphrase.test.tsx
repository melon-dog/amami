import { mnemonic1 } from "@amami/test-utils";

import { ShowSeedphrase } from "./ShowSeedphrase";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

const fixture = () => {
  const account = { type: "mnemonic" as const, mnemonic: mnemonic1 };
  return <ShowSeedphrase account={account} goToStep={goToStepMock} />;
};

beforeEach(() => {
  goToStepMock.mockClear();
});

describe("<ShowSeedphrase />", () => {
  test("mnemonic is displayed", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.click(screen.getByTestId("show-seedphrase-button")));

    mnemonic1.split(" ").forEach(word => {
      expect(screen.getByText(word)).toBeInTheDocument();
    });

    const confirmBtn = screen.getByRole("button", {
      name: "OK, I've recorded it",
    });
    expect(confirmBtn).toBeEnabled();
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledWith({
      type: "verifySeedphrase",
      account: {
        type: "mnemonic",
        mnemonic: mnemonic1,
      },
    });
  });

  test("social mnemonic continues through the social onboarding callback", async () => {
    const user = userEvent.setup();
    const onSocialContinueMock = vi.fn();
    const social = {
      provider: "google" as const,
      socialId: "google-user-id",
      socialPassphrase: "my social passphrase",
      label: "user@example.com",
    };
    render(
      <ShowSeedphrase
        account={{ type: "mnemonic", mnemonic: mnemonic1, social }}
        goToStep={goToStepMock}
        onSocialContinue={onSocialContinueMock}
      />
    );

    const confirmBtn = screen.getByRole("button", {
      name: "I already have it written down",
    });
    await act(() => user.click(confirmBtn));

    expect(onSocialContinueMock).toHaveBeenCalledWith({
      type: "mnemonic",
      mnemonic: mnemonic1,
      social,
    });
    expect(goToStepMock).not.toHaveBeenCalled();
  });
});
