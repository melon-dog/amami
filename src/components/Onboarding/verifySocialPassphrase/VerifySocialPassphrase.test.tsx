import { type AmamiStore, makeStore, mockToast } from "@amami/state";
import { mnemonic1 } from "@amami/test-utils";
import { defaultDerivationPathTemplate } from "@amami/tezos";

import { VerifySocialPassphrase } from "./VerifySocialPassphrase";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const { restoreSocialAccountMock } = vi.hoisted(() => ({
  restoreSocialAccountMock: vi.fn(),
}));

vi.mock("@amami/state", async importOriginal => {
  const actual = (await importOriginal()) as any;

  return {
    ...actual,
    useRestoreSocialAccount: () => restoreSocialAccountMock,
  };
});

const goToStep = vi.fn();
const social = {
  provider: "google" as const,
  socialId: "google-user-id",
  socialPassphrase: "my social passphrase",
  label: "Google",
};
const account = { type: "mnemonic" as const, mnemonic: mnemonic1, social };

let store: AmamiStore;

const fixture = (props?: {
  validatedMasterPassword?: string;
  onClose?: () => void;
}) => (
  <VerifySocialPassphrase
    account={account}
    goToStep={goToStep}
    {...props}
  />
);

describe("<VerifySocialPassphrase />", () => {
  beforeEach(() => {
    store = makeStore();
    goToStep.mockClear();
    mockToast.mockClear();
    restoreSocialAccountMock.mockReset();
  });

  it("rejects a passphrase that does not match", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    await act(() => user.type(screen.getByPlaceholderText("Enter your social passphrase"), "wrong"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    expect(screen.getByText("The passphrase doesn't match. Please try again.")).toBeVisible();
    expect(goToStep).not.toHaveBeenCalled();
    expect(restoreSocialAccountMock).not.toHaveBeenCalled();
  });

  it("continues to the master password step on a matching passphrase", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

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

  it("creates the account directly when the master password is already validated", async () => {
    restoreSocialAccountMock.mockResolvedValue([]);
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(fixture({ validatedMasterPassword: "master-password", onClose }), { store });

    await act(() =>
      user.type(
        screen.getByPlaceholderText("Enter your social passphrase"),
        social.socialPassphrase
      )
    );
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    await waitFor(() =>
      expect(restoreSocialAccountMock).toHaveBeenCalledWith({
        mnemonic: mnemonic1,
        password: "master-password",
        label: social.label,
        provider: social.provider,
        socialId: social.socialId,
        passphrase: social.socialPassphrase,
      })
    );
    expect(goToStep).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
