import { mockSecretKeyAccount } from "@amami/core";

import { UpgradeSuccessModal } from "./UpgradeSuccessModal";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";
import { WalletSecretsModal } from "../../views/settings/secrets/WalletSecretsModal";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

vi.mock("./KeyringManagerModal", () => ({
  KeyringManagerModal: ({ account }: { account: { address: { pkh: string } } }) => (
    <div data-testid="keyring-manager-modal-stub">{account.address.pkh}</div>
  ),
}));

const account = mockSecretKeyAccount(0);

beforeEach(() => {
  dynamicModalContextMock.openWith.mockClear();
  dynamicModalContextMock.onClose.mockClear();
});

describe("<UpgradeSuccessModal />", () => {
  it("confirms the upgrade, reminds the user to back up and closes with Done", async () => {
    const user = userEvent.setup();
    render(<UpgradeSuccessModal account={account} />);

    const heading = screen.getByRole("heading", { name: "Account upgraded" });
    expect(heading).toBeVisible();
    expect(heading).not.toHaveClass("text-2xl");
    expect(
      heading.parentElement?.previousElementSibling?.querySelector("svg")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Your account is upgraded with a post-quantum signing key.")
    ).toBeVisible();
    const checklist = screen.getByTestId("upgrade-success-checklist");
    expect(checklist.querySelectorAll("li")).toHaveLength(3);
    expect(checklist).toHaveTextContent("Your address stays the same.");
    expect(checklist).toHaveTextContent(
      "Your signing key is now post-quantum (tz5)."
    );
    expect(checklist).toHaveTextContent(
      "The insecure classic key was removed from your keyring."
    );
    expect(checklist.querySelectorAll("li svg")).toHaveLength(3);
    expect(
      screen.getByTestId("upgrade-success-backup-reminder")
    ).toHaveTextContent(KEYRING_BACKUP_NOTICE);

    await act(() =>
      user.click(screen.getByTestId("upgrade-success-done"))
    );
    expect(dynamicModalContextMock.onClose).toHaveBeenCalledTimes(1);
  });

  it("hides the backup reminder when the rescue key comes from the seed", () => {
    render(<UpgradeSuccessModal account={account} requiresBackup={false} />);

    expect(
      screen.queryByTestId("upgrade-success-backup-reminder")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("upgrade-success-secrets")
    ).not.toBeInTheDocument();
  });

  it("opens Manage keyring for the upgraded account", async () => {
    const user = userEvent.setup();
    render(<UpgradeSuccessModal account={account} />);

    await act(() =>
      user.click(screen.getByTestId("upgrade-success-manage-keyring"))
    );

    expect(
      await screen.findByTestId("keyring-manager-modal-stub")
    ).toHaveTextContent(account.address.pkh);
    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      expect.anything(),
      { size: "md" }
    );
  });

  it("guides the user to inspect and write down their secrets", async () => {
    const user = userEvent.setup();
    render(<UpgradeSuccessModal account={account} />);

    expect(screen.getByTestId("upgrade-success-secrets")).toHaveTextContent(
      "Write down your secrets"
    );
    expect(screen.getByTestId("upgrade-success-secrets")).toHaveTextContent(
      "The rescue key cannot recover a lost key"
    );

    await act(() =>
      user.click(screen.getByTestId("upgrade-success-inspect-secrets"))
    );

    expect(dynamicModalContextMock.onClose).toHaveBeenCalled();
    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      expect.objectContaining({ type: WalletSecretsModal })
    );
    await waitFor(() => expect(window.location.hash).toBe("#/settings"));
  });
});
