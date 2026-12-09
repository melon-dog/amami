import { mockMnemonicAccount } from "@amami/core";
import { addTestAccount, makeStore } from "@amami/state";

import { SocialPassphraseUnlock } from "./SocialPassphraseUnlock";
import { act, render, screen, userEvent, waitFor, within } from "../../../mocks/testUtils";

const {
  revealMock,
  validateMock,
  onboardMock,
  onMasterPasswordValidated,
  isWaitingMock,
} = vi.hoisted(() => ({
  revealMock: vi.fn(),
  validateMock: vi.fn(),
  onboardMock: vi.fn(),
  onMasterPasswordValidated: vi.fn(),
  isWaitingMock: { value: false },
}));

vi.mock("@amami/state", async importOriginal => {
  const actual = (await importOriginal()) as any;

  return {
    ...actual,
    useAsyncActionHandler: () => ({
      isLoading: isWaitingMock.value,
      handleAsyncAction: async (fn: () => Promise<void>) => {
        await fn();
      },
    }),
    useRevealSocialPassphrase: () => revealMock,
    useValidateMasterPassword: () => validateMock,
  };
});

vi.mock("../useSocialOnboarding", () => ({
  useSocialOnboarding: () => ({ isLoading: isWaitingMock.value, onboard: onboardMock }),
}));

const goToStep = vi.fn();

describe("<SocialPassphraseUnlock />", () => {
  beforeEach(() => {
    isWaitingMock.value = false;
    revealMock.mockReset();
    validateMock.mockReset();
    onboardMock.mockReset();
    onMasterPasswordValidated.mockReset();
  });

  it("locks and hides the master password while the provider request is pending", () => {
    isWaitingMock.value = true;
    render(
      <SocialPassphraseUnlock
        goToStep={goToStep}
        onMasterPasswordValidated={onMasterPasswordValidated}
        provider="google"
      />
    );

    const input = screen.getByPlaceholderText("Enter your master password");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("readonly");
    expect(screen.queryByTestId("eye-icon")).not.toBeInTheDocument();
    expect(screen.queryByTestId("eye-slash-icon")).not.toBeInTheDocument();
  });

  it("reports the validated master password before starting the social login", async () => {
    revealMock.mockResolvedValue("my social passphrase");
    validateMock.mockResolvedValue(undefined);
    onboardMock.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(
      <SocialPassphraseUnlock
        goToStep={goToStep}
        onMasterPasswordValidated={onMasterPasswordValidated}
        provider="google"
      />
    );

    await act(() =>
      user.type(screen.getByPlaceholderText("Enter your master password"), "master-password")
    );
    await act(() => user.click(screen.getByRole("button", { name: "Unlock" })));

    await waitFor(() => {
      expect(validateMock).toHaveBeenCalledWith("master-password");
      expect(revealMock).toHaveBeenCalledWith("master-password");
      expect(onMasterPasswordValidated).toHaveBeenCalledWith("master-password");
      expect(onboardMock).toHaveBeenCalledWith("my social passphrase");
    });
  });

  it("recovers with a different existing passphrase", async () => {
    const passphrase = "abandon ability able about above absent absorb abstract absurd abuse";
    validateMock.mockResolvedValue(undefined);
    onboardMock.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(
      <SocialPassphraseUnlock
        goToStep={goToStep}
        onMasterPasswordValidated={onMasterPasswordValidated}
        provider="google"
      />
    );

    await act(() =>
      user.click(screen.getByRole("button", { name: "Use a different passphrase" }))
    );
    expect(screen.getByText("Recover Social Accounts")).toBeInTheDocument();

    await act(() =>
      user.type(screen.getByPlaceholderText("Enter your master password"), "master-password")
    );
    const inputs = within(screen.getByTestId("social-passphrase-words")).getAllByTestId(
      "mnemonic-input"
    );
    const words = passphrase.split(" ");
    for (const [index, word] of words.entries()) {
      await act(() => user.type(inputs[index], word));
    }
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Recover accounts" })).toBeEnabled()
    );
    await act(() => user.click(screen.getByRole("button", { name: "Recover accounts" })));

    await waitFor(() => {
      expect(validateMock).toHaveBeenCalledWith("master-password");
      expect(onMasterPasswordValidated).toHaveBeenCalledWith("master-password");
      expect(onboardMock).toHaveBeenCalledWith(passphrase);
      expect(revealMock).not.toHaveBeenCalled();
    });
  });

  it("disables recovery when the wallet already has social accounts", () => {
    const store = makeStore();
    addTestAccount(
      store,
      mockMnemonicAccount(0, { socialProvider: "google", socialId: "google-user-id" })
    );

    render(
      <SocialPassphraseUnlock
        goToStep={goToStep}
        onMasterPasswordValidated={onMasterPasswordValidated}
        provider="google"
      />,
      { store }
    );

    expect(screen.getByRole("button", { name: "Use a different passphrase" })).toBeDisabled();
    expect(
      screen.getByText(
        "Remove your existing social accounts before recovering with a different passphrase."
      )
    ).toBeInTheDocument();
  });
});
