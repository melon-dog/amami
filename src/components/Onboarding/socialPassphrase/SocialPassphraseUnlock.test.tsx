import { SocialPassphraseUnlock } from "./SocialPassphraseUnlock";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const { revealMock, validateMock, onboardMock, onMasterPasswordValidated } = vi.hoisted(() => ({
  revealMock: vi.fn(),
  validateMock: vi.fn(),
  onboardMock: vi.fn(),
  onMasterPasswordValidated: vi.fn(),
}));

vi.mock("@amami/state", async importOriginal => {
  const actual = (await importOriginal()) as any;

  return {
    ...actual,
    useAsyncActionHandler: () => ({
      isLoading: false,
      handleAsyncAction: async (fn: () => Promise<void>) => {
        await fn();
      },
    }),
    useRevealSocialPassphrase: () => revealMock,
    useValidateMasterPassword: () => validateMock,
  };
});

vi.mock("../useSocialOnboarding", () => ({
  useSocialOnboarding: () => ({ isLoading: false, onboard: onboardMock }),
}));

const goToStep = vi.fn();

describe("<SocialPassphraseUnlock />", () => {
  beforeEach(() => {
    revealMock.mockReset();
    validateMock.mockReset();
    onboardMock.mockReset();
    onMasterPasswordValidated.mockReset();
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
});
