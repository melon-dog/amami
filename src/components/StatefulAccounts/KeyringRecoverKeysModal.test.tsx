import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, accountsActions, makeStore } from "@amami/state";
import { decrypt, encrypt } from "@amami/crypto";
import { mnemonic1 } from "@amami/test-utils";

import { type RescueKeyMaterial } from "./rescueKeyInput";

import { KeyringRecoverKeysModal } from "./KeyringRecoverKeysModal";
import { deriveRescueKey } from "./pqKeyDerivation";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const deriveRescueKeyMock = vi.hoisted(() => vi.fn());
const deriveKeyringKeyMock = vi.hoisted(() => vi.fn());
type PqDerivationModule = {
  deriveRescueKey: (params: {
    mnemonic: string;
    accountIndex: number;
    keyIndex: number;
    passphrase?: string;
  }) => RescueKeyMaterial;
  deriveKeyringKey: (params: {
    mnemonic: string;
    accountIndex: number;
    scheme: "ml-dsa-44" | "slh-dsa-sha2-128s";
    keyIndex: number;
    passphrase?: string;
  }) => RescueKeyMaterial;
};
vi.mock("./pqKeyDerivation", async () => {
  const actual = await vi.importActual<PqDerivationModule>("./pqKeyDerivation");
  deriveRescueKeyMock.mockImplementation(actual.deriveRescueKey);
  deriveKeyringKeyMock.mockImplementation(actual.deriveKeyringKey);
  return {
    ...actual,
    deriveRescueKey: deriveRescueKeyMock,
    deriveKeyringKey: deriveKeyringKeyMock,
  };
});

const PASSWORD = "password123";

let store: AmamiStore;
let mnemonicAccount: ReturnType<typeof mockMnemonicAccount>;

beforeEach(async () => {
  const actual = await vi.importActual<PqDerivationModule>("./pqKeyDerivation");
  deriveRescueKeyMock.mockReset();
  deriveRescueKeyMock.mockImplementation(actual.deriveRescueKey);
  deriveKeyringKeyMock.mockReset();
  deriveKeyringKeyMock.mockImplementation(actual.deriveKeyringKey);
  store = makeStore();
  mnemonicAccount = mockMnemonicAccount(2, { label: "Seed account" });
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: mnemonicAccount.seedFingerPrint,
      accounts: [mnemonicAccount],
      encryptedMnemonic: await encrypt(mnemonic1, PASSWORD),
    })
  );
});

const renderModal = (onClose = vi.fn()) => {
  const derived = deriveRescueKey({
    mnemonic: mnemonic1,
    accountIndex: 0,
    keyIndex: 0,
  });
  render(
    <KeyringRecoverKeysModal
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
  return { derived, onClose };
};

const submit = async (user: ReturnType<typeof userEvent.setup>) => {
  await act(() =>
    user.type(screen.getByTestId("keyring-recover-password"), PASSWORD)
  );
  await act(() => user.tab());
  await waitFor(() =>
    expect(screen.getByTestId("keyring-recover-submit")).toBeEnabled()
  );
  await act(() => user.click(screen.getByTestId("keyring-recover-submit")));
};

describe("<KeyringRecoverKeysModal />", () => {
  it("stores the rescue secret derived from the seed", async () => {
    const user = userEvent.setup();
    const cheap = (role: string) =>
      vi.fn(({ accountIndex, keyIndex }: { accountIndex: number; keyIndex: number }) => ({
        name: "rescue_key",
        scheme: "slh-dsa-sha2-128s" as const,
        publicKey: `${role}-${accountIndex}-${keyIndex}`,
        secretKey: `secret-${role}-${accountIndex}-${keyIndex}`,
      }));
    deriveRescueKeyMock.mockImplementation(cheap("rescue"));
    deriveKeyringKeyMock.mockImplementation(cheap("keyring"));
    const { derived, onClose } = renderModal();

    await submit(user);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), {
      timeout: 5_000,
    });
    const stored =
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        mnemonicAccount.address.pkh
      ]?.rescue_key;
    expect(stored).toBeDefined();
    expect(await decrypt(stored!, PASSWORD)).toBe(derived.secretKey);
  });

  it("rejects a seed which does not match the on-chain rescue key", async () => {
    const user = userEvent.setup();
    renderModal();
    const notMatching = {
      name: "rescue_key",
      scheme: "slh-dsa-sha2-128s" as const,
      publicKey: "SLpk1notMatchingAnyKeyOfThisAccount",
      secretKey: "SLsk1notMatching",
    };
    deriveRescueKeyMock.mockReturnValue(notMatching);
    deriveKeyringKeyMock.mockReturnValue(notMatching);

    await submit(user);

    expect(await screen.findByTestId("keyring-recover-error")).toHaveTextContent(
      "This seed does not match any key of this account's keyring."
    );
  });
});
