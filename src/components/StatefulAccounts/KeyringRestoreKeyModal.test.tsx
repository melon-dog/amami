import { type SecretKeyAccount, mockMnemonicAccount, mockSecretKeyAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
  mockToast,
} from "@amami/state";
import { decrypt, encrypt } from "@amami/crypto";
import { mnemonic1 } from "@amami/test-utils";
import { mockBlsSecretKey } from "@amami/tezos";

import { KeyringRestoreKeyModal } from "./KeyringRestoreKeyModal";
import { CURRENT_RESCUE_KEY_DERIVATION } from "./rescueKeyDerivation";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const PASSWORD = "password123";
const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const ED_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

let store: AmamiStore;
let account: SecretKeyAccount;

beforeEach(async () => {
  mockToast.mockClear();
  store = makeStore();
  account = {
    ...mockSecretKeyAccount(0),
    pk: ED_PUBLIC,
    address: { type: "implicit", pkh: ED_PKH },
    keyring: {
      keys: [
        { name: "default", scheme: "ed25519", publicKey: ED_PUBLIC },
        {
          name: "rescue_key",
          scheme: "slh-dsa-sha2-128s",
          publicKey: "SLpk1yg5nCRm73NpN4FZY2QzB2m2o3Z6TZwCgbquKLxsvrAGYkkAMA",
        },
      ],
    },
  };
  addTestAccount(store, account);
  store.dispatch(
    accountsActions.addSecretKey({
      pkh: ED_PKH,
      encryptedSecretKey: await encrypt(ED_SECRET, PASSWORD),
    })
  );
});

const renderModal = (onClose = vi.fn()) => {
  render(
    <KeyringRestoreKeyModal
      account={account}
      keyring={account.keyring!}
      onClose={onClose}
    />,
    { store }
  );
  return onClose;
};

const fillAndSubmit = async (
  user: ReturnType<typeof userEvent.setup>,
  secretKey: string
) => {
  await act(() => user.type(screen.getByPlaceholderText("Private key"), secretKey));
  await act(() =>
    user.type(screen.getByTestId("keyring-restore-password"), PASSWORD)
  );
  await act(() => user.tab());
  await waitFor(() =>
    expect(screen.getByTestId("keyring-restore-submit")).toBeEnabled()
  );
  await act(() => user.click(screen.getByTestId("keyring-restore-submit")));
};

describe("<KeyringRestoreKeyModal />", () => {
  it("stores the encrypted secret of an existing keyring entry", async () => {
    const user = userEvent.setup();
    const onClose = renderModal();

    await fillAndSubmit(user, ED_SECRET);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    const stored =
      store.getState().accounts.keyringSecretKeys.mainnet?.[ED_PKH]?.default;
    expect(stored).toBeDefined();
    expect(await decrypt(stored!, PASSWORD)).toBe(ED_SECRET);
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Secret for "default" restored on this device.',
        status: "success",
      })
    );
  });

  it("rejects a key which is not part of the keyring", async () => {
    const user = userEvent.setup();
    const onClose = renderModal();

    await fillAndSubmit(user, mockBlsSecretKey);

    expect(await screen.findByTestId("keyring-restore-error")).toHaveTextContent(
      "This key does not belong to this account's keyring."
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[ED_PKH]
    ).toBeUndefined();
  });

  it("derives the rescue key from the account seed", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const mnemonicAccount = mockMnemonicAccount(2, { label: "Seed account" });
    store.dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: mnemonicAccount.seedFingerPrint,
        accounts: [mnemonicAccount],
        encryptedMnemonic: await encrypt(mnemonic1, PASSWORD),
      })
    );
    const derived = CURRENT_RESCUE_KEY_DERIVATION.derive({
      mnemonic: mnemonic1,
      accountPkh: mnemonicAccount.address.pkh,
      index: 0,
    });
    render(
      <KeyringRestoreKeyModal
        account={mnemonicAccount}
        keyring={{
          keys: [
            { name: "default", scheme: "ed25519", publicKey: mnemonicAccount.pk },
            {
              name: "rescue_key",
              scheme: "slh-dsa-sha2-128s",
              publicKey: derived.publicKey,
            },
          ],
        }}
        onClose={onClose}
      />,
      { store }
    );

    await act(() =>
      user.type(screen.getByTestId("keyring-restore-password"), PASSWORD)
    );
    await act(() => user.click(screen.getByTestId("derive-rescue-key")));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    const stored =
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        mnemonicAccount.address.pkh
      ]?.rescue_key;
    expect(stored).toBeDefined();
    expect(await decrypt(stored!, PASSWORD)).toBe(derived.secretKey);
  });
});
