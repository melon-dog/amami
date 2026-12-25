import {
  type SecretKeyAccount,
  mockBlsSecretKeyAccount,
  mockMnemonicAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
  mockToast,
} from "@amami/state";
import { decrypt, encrypt } from "@amami/crypto";
import { mnemonic1 } from "@amami/test-utils";
import {
  deriveRescueKey,
  encodePublicKey,
  encodeSecretKey,
} from "@amami/pq-crypto";

import { UpgradeSuccessModal } from "./UpgradeSuccessModal";
import { deriveRescueKey as deriveTzipRescueKey } from "./pqKeyDerivation";
import { UpgradeAccountModal } from "./UpgradeAccountModal";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getManagerKey: vi.fn(),
  getRpcAccountStates: vi.fn(),
  getRpcChainId: vi.fn().mockResolvedValue("NetX"),
  submitUpgradeAccountOperation: vi.fn().mockResolvedValue({ opHash: "ooUpgrade" }),
  submitKeyringChangeOperation: vi.fn().mockResolvedValue({ opHash: "ooRotate" }),
  waitForViennaOperation: vi.fn().mockResolvedValue(undefined),
}));

import {
  derivePublicKeyPair,
  getManagerKey,
  getRpcAccountStates,
  getRpcChainId,
  mockBlsPublicKey,
  mockBlsPublicKeyHash,
  mockBlsSecretKey,
  submitKeyringChangeOperation,
  submitUpgradeAccountOperation,
  upgradeAcknowledgmentStatement,
  waitForViennaOperation,
} from "@amami/tezos";

const PASSWORD = "password123";

/** Accounts without a seed need an explicit opt-in for a random tz5 key. */
const acceptRandomTz5 = async (user: ReturnType<typeof userEvent.setup>) => {
  const checkbox = screen.queryByTestId("random-tz5-checkbox");
  if (checkbox) {
    await act(() => user.click(checkbox));
  }
};


const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const ED_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

let store: AmamiStore;
let account: SecretKeyAccount;

beforeEach(async () => {
  mockToast.mockClear();
  syncAccountKeyringMock.mockReset();
  syncAccountKeyringMock.mockImplementation(async (account: any) => ({
    status: "legacy",
    account,
  }));
  dynamicModalContextMock.openWith.mockClear();
  dynamicModalContextMock.onClose.mockClear();
  store = makeStore();
  vi.mocked(submitUpgradeAccountOperation).mockClear();
  vi.mocked(submitUpgradeAccountOperation).mockResolvedValue({ opHash: "ooUpgrade" } as any);
  vi.mocked(getRpcChainId).mockClear();
  vi.mocked(getRpcChainId).mockResolvedValue("NetX");
  vi.mocked(getManagerKey).mockReset();
  vi.mocked(getManagerKey).mockResolvedValue(ED_PUBLIC);
  vi.mocked(getRpcAccountStates).mockReset();
  vi.mocked(getRpcAccountStates).mockResolvedValue([
    {
      address: ED_PKH,
      balance: 100_000_000,
      stakedBalance: 0,
      unstakedBalance: 0,
      delegate: null,
    },
  ] as any);
  vi.mocked(submitKeyringChangeOperation).mockClear();
  vi.mocked(submitKeyringChangeOperation).mockResolvedValue({ opHash: "ooRotate" } as any);
  vi.mocked(waitForViennaOperation).mockClear();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
  account = {
    ...mockSecretKeyAccount(0),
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
  it("shows a plain-language summary and opens the success modal after upgrading", async () => {
    const user = userEvent.setup();
    render(<UpgradeAccountModal account={account} />, { store });

    expect(screen.getByText("Upgrade your account")).toBeVisible();
    expect(
      screen.getByText(
        "Future-proof your account without changing your address."
      )
    ).toBeVisible();
    expect(screen.queryByText(/experimental flow/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId("upgrade-backup-reminder")).not.toBeInTheDocument();
    expect(screen.getByTestId("upgrade-summary-account")).toHaveTextContent(
      account.label
    );
    expect(
      screen.getByTestId("upgrade-summary-account").querySelector("[data-testid='address-tile']")
    ).toBeInTheDocument();
    expect(screen.getByTestId("network")).toHaveTextContent("Mainnet");
    expect(screen.getByTestId("upgrade-benefit-address")).toHaveTextContent(
      "Keep your address"
    );
    expect(screen.getByTestId("upgrade-benefit-address")).toHaveTextContent(
      "Your address stays the same"
    );
    expect(
      screen.getByTestId("upgrade-benefit-signing-keys")
    ).toHaveTextContent("Configure your signing keys");
    expect(
      screen.getByTestId("upgrade-benefit-signing-keys")
    ).toHaveTextContent("Add, switch or rotate signing keys");
    expect(screen.getByTestId("upgrade-benefit-rescue")).toHaveTextContent(
      "Post-quantum rescue key"
    );
    expect(screen.getByTestId("upgrade-benefit-rescue")).toHaveTextContent(
      "A rescue key helps protect your funds"
    );
    expect(screen.getAllByTestId("upgrade-benefit-arrow")).toHaveLength(2);
    expect(
      screen.getByText(
        /The rescue key is not a wallet backup\. It cannot restore a forgotten password, seed phrase or secret key\./
      )
    ).toBeVisible();

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-continue")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-continue")));

    const acknowledgment = await screen.findByTestId("upgrade-acknowledgment");
    expect(
      screen.getByText("You will sign this exact message:")
    ).toBeVisible();
    expect(acknowledgment.closest("details")).not.toBeInTheDocument();
    expect(acknowledgment).toHaveTextContent(
      "Tezos: upgrade account tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb on chain NetX"
    );
    expect(acknowledgment).toHaveTextContent(
      "The rescue key cannot recover a lost key."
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
    const rescuePublicKey = (
      vi.mocked(submitUpgradeAccountOperation).mock.calls[0][0].rescueKey
        .publicKey
    );
    const expectedStatement = upgradeAcknowledgmentStatement({
      account: ED_PKH,
      chainId: "NetX",
      rescuePublicKey,
    });
    expect(screen.getByTestId("upgrade-statement").textContent).toBe(
      expectedStatement
    );
    const highlightedRescueKey = screen.getByTestId(
      "upgrade-statement-rescue-key"
    );
    expect(highlightedRescueKey).toHaveTextContent(rescuePublicKey);
    expect(highlightedRescueKey).toHaveClass("text-primary-light");
    expect(waitForViennaOperation).toHaveBeenCalledWith(
      expect.anything(),
      "ooUpgrade"
    );
    expect(submitKeyringChangeOperation).not.toHaveBeenCalled();

    await waitFor(() => {
      const storedKeyring =
        store.getState().accounts.keyrings.mainnet?.[ED_PKH]?.keyring;
      expect(storedKeyring?.keys).toHaveLength(2);
      expect(
        storedKeyring?.keys.find(key => key.name === "default")
      ).toEqual({
        name: "default",
        scheme: "ed25519",
        publicKey: ED_PUBLIC,
      });
      expect(
        storedKeyring?.keys.find(key => key.name === "rescue_key")?.scheme
      ).toBe("slh-dsa-sha2-128s");
    }, { timeout: 10_000 });
    const secrets =
      store.getState().accounts.keyringSecretKeys.mainnet?.[ED_PKH];
    expect(secrets?.default).toBeUndefined();
    expect(secrets?.rescue_key).toBeDefined();
    if (secrets?.rescue_key) {
      expect(await decrypt(secrets.rescue_key, PASSWORD)).toMatch(/^SLsk/);
    }

    await waitFor(() =>
      expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
        expect.objectContaining({ type: UpgradeSuccessModal }),
        { size: "md" }
      )
    );
    const openCall = vi.mocked(dynamicModalContextMock.openWith).mock.calls[0];
    const successModal = openCall[0] as unknown as {
      props: { account: { keyring?: { keys: Array<{ name: string }> } } };
    };
    expect(
      successModal.props.account.keyring?.keys.map(key => key.name)
    ).toEqual(["default", "rescue_key"]);
    expect(dynamicModalContextMock.onClose).not.toHaveBeenCalled();
    expect(screen.getByText("Account upgraded")).toBeVisible();
  });

  it("uses a custom rescue key when provided", async () => {
    const user = userEvent.setup();
    render(<UpgradeAccountModal account={account} />, { store });
    const pair = deriveRescueKey({ seed: new Uint8Array(32).fill(9) });
    const secretKey = encodeSecretKey("slh-dsa-sha2-128s", {
      sk: pair.secretKey,
      pk: pair.publicKey,
    });
    const publicKey = encodePublicKey("slh-dsa-sha2-128s", pair.publicKey);

    expect(screen.getByTestId("rescue-key-source-random")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await act(() => user.click(screen.getByTestId("rescue-key-source-custom")));
    await act(() =>
      user.type(screen.getByTestId("custom-rescue-key-input"), secretKey)
    );
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-continue")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-continue")));
    const submit = await screen.findByTestId("upgrade-account-submit");
    await act(() => user.click(submit));

    await waitFor(() =>
      expect(submitUpgradeAccountOperation).toHaveBeenCalledTimes(1)
    );
    expect(submitUpgradeAccountOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        rescueKey: expect.objectContaining({ publicKey }),
      })
    );
    expect(screen.getByTestId("upgrade-statement-rescue-key")).toHaveTextContent(
      publicKey
    );
  });

  it("derives the rescue key from the seed by default for mnemonic accounts", async () => {
    const user = userEvent.setup();
    const derivationPath = "44'/1729'/0'/0'";
    const { pk, pkh } = await derivePublicKeyPair(
      mnemonic1,
      derivationPath,
      "ed25519"
    );
    const mnemonicAccount = mockMnemonicAccount(2, {
      label: "Seed account",
      pk,
      address: { type: "implicit", pkh },
      derivationPath,
    });
    store.dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: mnemonicAccount.seedFingerPrint,
        accounts: [mnemonicAccount],
        encryptedMnemonic: await encrypt(mnemonic1, PASSWORD),
      })
    );
    const derived = deriveTzipRescueKey({
      mnemonic: mnemonic1,
      accountIndex: 0,
      keyIndex: 0,
    });
    render(<UpgradeAccountModal account={mnemonicAccount} />, { store });

    expect(screen.getByTestId("rescue-key-source-seed")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-continue")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-continue")));

    expect(await screen.findByTestId("upgrade-statement-rescue-key")).toHaveTextContent(
      derived.publicKey
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-submit")));

    await waitFor(() =>
      expect(submitUpgradeAccountOperation).toHaveBeenCalledWith(
        expect.objectContaining({
          rescueKey: expect.objectContaining({ publicKey: derived.publicKey }),
        })
      )
    );
  });

  it("upgrades a BLS account with its BLS acknowledgment key", async () => {
    const blsAccount = mockBlsSecretKeyAccount("BLS account");
    addTestAccount(store, blsAccount);
    store.dispatch(
      accountsActions.addSecretKey({
        pkh: mockBlsPublicKeyHash,
        encryptedSecretKey: await encrypt(mockBlsSecretKey, PASSWORD),
      })
    );
    const user = userEvent.setup();
    render(<UpgradeAccountModal account={blsAccount} />, { store });

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-continue")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-continue")));
    const submit = await screen.findByTestId("upgrade-account-submit");
    await act(() => user.click(submit));

    await waitFor(() =>
      expect(submitUpgradeAccountOperation).toHaveBeenCalledTimes(1)
    );
    expect(submitUpgradeAccountOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        account: mockBlsPublicKeyHash,
        publicKey: mockBlsPublicKey,
        acknowledgmentKey: {
          scheme: "bls",
          secretKey: mockBlsSecretKey,
        },
      })
    );
    await waitFor(() => {
      const storedKeyring =
        store.getState().accounts.keyrings.mainnet?.[mockBlsPublicKeyHash]
          ?.keyring;
      expect(
        storedKeyring?.keys.find(key => key.name === "default")
      ).toEqual({
        name: "default",
        scheme: "bls",
        publicKey: mockBlsPublicKey,
      });
    }, { timeout: 10_000 });
  });

  it("disables upgrading until the node chain id is available and retries", async () => {
    vi.mocked(getRpcChainId).mockRejectedValueOnce(new Error("RPC unavailable"));
    const user = userEvent.setup();
    render(<UpgradeAccountModal account={account} />, { store });

    expect(await screen.findByTestId("upgrade-material-error")).toHaveTextContent(
      "We couldn't prepare your rescue key."
    );
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    expect(screen.getByTestId("upgrade-account-continue")).toBeDisabled();

    await act(() => user.click(screen.getByTestId("retry-upgrade-material")));
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-continue")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-continue")));
    await screen.findByTestId("upgrade-acknowledgment");
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-submit")).toBeEnabled()
    );
  });

  it("only rotates the insecure default of an already stateful account", async () => {
    const user = userEvent.setup();
    const keyring = {
      keys: [
        { name: "default", scheme: "ed25519" as const, publicKey: ED_PUBLIC },
        {
          name: "rescue_key",
          scheme: "slh-dsa-sha2-128s" as const,
          publicKey: "SLpk1dummy",
        },
      ],
    };
    syncAccountKeyringMock.mockImplementation(async (item: any) => ({
      status: "synced",
      keyring,
      account: { ...item, keyring },
    }));
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: "mainnet",
        pkh: ED_PKH,
        keyring,
      })
    );
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh: ED_PKH,
        keyName: "rescue_key",
        encryptedSecretKey: await encrypt("SLsk1dummy", PASSWORD),
      })
    );
    render(<UpgradeAccountModal account={{ ...account, keyring }} />, { store });

    expect(screen.getByTestId("upgrade-rotate-only")).toBeInTheDocument();
    expect(
      screen.queryByTestId("rescue-key-source-seed")
    ).not.toBeInTheDocument();

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.click(screen.getByTestId("random-tz5-checkbox")));
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-continue")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-continue")));
    await act(async () => {
      user.click(await screen.findByTestId("upgrade-account-submit"));
    });

    await waitFor(() =>
      expect(submitKeyringChangeOperation).toHaveBeenCalledTimes(1)
    );
    expect(submitUpgradeAccountOperation).not.toHaveBeenCalled();
  });

  it("warns when the balance does not cover both operations", async () => {
    vi.mocked(getRpcAccountStates).mockResolvedValue([
      {
        address: ED_PKH,
        balance: 0,
        stakedBalance: 0,
        unstakedBalance: 0,
        delegate: null,
      },
    ] as any);
    const user = userEvent.setup();
    render(<UpgradeAccountModal account={account} />, { store });

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("upgrade-account-continue")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("upgrade-account-continue")));

    expect(
      await screen.findByTestId("upgrade-balance-shortfall")
    ).toBeInTheDocument();
  });
});
