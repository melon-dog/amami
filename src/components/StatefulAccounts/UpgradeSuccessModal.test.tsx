import { mockSecretKeyAccount } from "@amami/core";

import { UpgradeSuccessModal } from "./UpgradeSuccessModal";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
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

    expect(screen.getByText("Account upgraded")).toBeVisible();
    expect(
      screen.getByText(/You can change your signing keys anytime in Manage keyring/)
    ).toBeVisible();
    expect(
      screen.getByTestId("upgrade-success-backup-reminder")
    ).toHaveTextContent(KEYRING_BACKUP_NOTICE);

    await act(() =>
      user.click(screen.getByTestId("upgrade-success-done"))
    );
    expect(dynamicModalContextMock.onClose).toHaveBeenCalledTimes(1);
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
});
