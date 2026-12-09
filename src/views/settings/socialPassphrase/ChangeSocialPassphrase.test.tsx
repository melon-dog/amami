import { act, dynamicModalContextMock, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";
import { ChangeSocialPassphrase } from "./ChangeSocialPassphrase";

const { validateMasterPasswordMock, reconstructSocialAccountsMock } = vi.hoisted(() => ({
  validateMasterPasswordMock: vi.fn(),
  reconstructSocialAccountsMock: vi.fn(),
}));

vi.mock("@amami/state", async importOriginal => {
  const actual = (await importOriginal()) as any;

  return {
    ...actual,
    useAsyncActionHandler: () => ({
      isLoading: false,
      handleAsyncAction: (fn: () => Promise<unknown>) => fn(),
    }),
    useReconstructSocialAccounts: () => reconstructSocialAccountsMock,
    useValidateMasterPassword: () => validateMasterPasswordMock,
  };
});

describe("<ChangeSocialPassphrase />", () => {
  beforeEach(() => {
    dynamicModalContextMock.onClose.mockClear();
    validateMasterPasswordMock.mockReset();
    validateMasterPasswordMock.mockResolvedValue(undefined);
    reconstructSocialAccountsMock.mockReset();
    reconstructSocialAccountsMock.mockResolvedValue([]);
  });

  it("generates the new passphrase after validating the master password", async () => {
    const user = userEvent.setup();
    render(<ChangeSocialPassphrase />);

    await act(() =>
      user.type(screen.getByPlaceholderText("Enter your master password"), "master-password")
    );
    await act(() => user.click(screen.getByRole("checkbox")));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    expect(validateMasterPasswordMock).toHaveBeenCalledWith("master-password");
    await waitFor(() =>
      expect(screen.getByText("Record New Social Passphrase")).toBeInTheDocument()
    );

    const passphrase = Array.from({ length: 10 }, (_, index) =>
      screen.getByTestId(`social-passphrase-word-${index}`).textContent
    ).join(" ");

    for (const checkbox of screen.getAllByRole("checkbox")) {
      await act(() => user.click(checkbox));
    }

    await act(() => user.click(screen.getByRole("button", { name: "Change Passphrase" })));

    await waitFor(() =>
      expect(reconstructSocialAccountsMock).toHaveBeenCalledWith({
        newPassphrase: passphrase,
        masterPassword: "master-password",
      })
    );
    expect(dynamicModalContextMock.onClose).toHaveBeenCalled();
  });
});
