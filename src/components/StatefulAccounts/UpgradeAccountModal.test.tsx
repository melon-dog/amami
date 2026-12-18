import { type SecretKeyAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
} from "@amami/state";
import { decrypt, encrypt } from "@amami/crypto";

import { UpgradeAccountModal } from "./UpgradeAccountModal";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  submitUpgradeAccountOperation: vi.fn().mockResolvedValue({ opHash: "ooUpgrade" }),
  submitKeyringChangeOperation: vi.fn().mockResolvedValue({ opHash: "ooRotate" }),
  waitForViennaOperation: vi.fn().mockResolvedValue(undefined),
}));

import {
  submitKeyringChangeOperation,
  submitUpgradeAccountOperation,
  waitForViennaOperation,
} from "@amami/tezos";

const PASSWORD = "password123";
const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const ED_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

let store: AmamiStore;
let account: SecretKeyAccount;

beforeEach(async () => {
  store = makeStore();
  vi.mocked(submitUpgradeAccountOperation).mockClear();
  vi.mocked(submitUpgradeAccountOperation).mockResolvedValue({ opHash: "ooUpgrade" } as any);
  vi.mocked(submitKeyringChangeOperation).mockClear();
  vi.mocked(submitKeyringChangeOperation).mockResolvedValue({ opHash: "ooRotate" } as any);
  vi.mocked(waitForViennaOperation).mockClear();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
  dynamicModalContextMock.onClose.mockClear();
  account = {
    type: "secret_key",
    curve: "ed25519",
    label: "Upgrade me",
    pk: ED_PUBLIC,
    address: { type: "implicit", pkh: ED_PKH },
  };
  addTestAccount(store, account);
  store.dispatch(
    accountsActions.addSecretKey({
      pkh: ED_PKH,
      encryptedSecretKey: await encrypt(ED_SECRET, PASSWORD),
    })
  );
});

describe("<UpgradeAccountModal />", () => {
  it("upgrades the account and stores the encrypted rescue key", async () => {
    const user = userEvent.setup();
    render(<UpgradeAccountModal account={account} />, { store });

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-submit")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-submit")));

    await waitFor(() =>
      expect(submitUpgradeAccountOperation).toHaveBeenCalledTimes(1)
    );
    expect(submitUpgradeAccountOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        account: ED_PKH,
        publicKey: ED_PUBLIC,
        acknowledgmentKey: { scheme: "ed25519", secretKey: ED_SECRET },
        rescueKey: expect.objectContaining({
          publicKey: expect.stringMatching(/^SLpk/),
          secretKey: expect.stringMatching(/^SLsk/),
        }),
      })
    );
    await waitFor(
      () =>
        expect(submitKeyringChangeOperation).toHaveBeenCalledWith(
          expect.objectContaining({
            source: ED_PKH,
            signer: {
              keyName: "default",
              scheme: "ed25519",
              secretKey: ED_SECRET,
            },
            change: expect.objectContaining({
              kind: "set_keys",
              keys: expect.arrayContaining([
                expect.objectContaining({
                  name: "default",
                  scheme: "slh-dsa-sha2-128s",
                }),
                expect.objectContaining({
                  name: "rescue_key",
                  scheme: "slh-dsa-sha2-128s",
                }),
              ]),
            }),
          })
        ),
      { timeout: 10_000 }
    );
    expect(waitForViennaOperation).toHaveBeenCalledWith(
      expect.anything(),
      "ooUpgrade"
    );
    expect(waitForViennaOperation).toHaveBeenCalledWith(
      expect.anything(),
      "ooRotate"
    );
    await waitFor(() => {
      const storedAccount = store.getState().accounts.items[0];
      expect(storedAccount.keyring?.keys).toHaveLength(2);
      expect(
        storedAccount.keyring?.keys.find(key => key.name === "default")
          ?.scheme
      ).toBe("slh-dsa-sha2-128s");
      expect(
        storedAccount.keyring?.keys.find(key => key.name === "rescue_key")
          ?.scheme
      ).toBe("slh-dsa-sha2-128s");
      const secrets = store.getState().accounts.keyringSecretKeys[ED_PKH]!;
      expect(secrets.default).toBeDefined();
      expect(secrets.rescue_key).toBeDefined();
    }, { timeout: 10_000 });
    const secrets = store.getState().accounts.keyringSecretKeys[ED_PKH]!;
    expect(await decrypt(secrets.default!, PASSWORD)).toMatch(/^SLsk/);
    await waitFor(() => expect(dynamicModalContextMock.onClose).toHaveBeenCalled());
  });
});
