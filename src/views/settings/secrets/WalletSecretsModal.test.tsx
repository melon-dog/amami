import { Dialog, Portal } from "@amami/components";
import { type SecretKeyAccount, mockMnemonicAccount, mockSecretKeyAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
  settingsActions,
} from "@amami/state";
import { type EncryptedData, encrypt } from "@amami/crypto";
import type * as DiscoveryModule from "../../../components/StatefulAccounts/usePqKeyDiscovery";

type CryptoModule = {
  decrypt: (
    data: EncryptedData,
    password: string,
    mode?: "V1" | "V2"
  ) => Promise<string>;
  encrypt: (data: string, password: string) => Promise<EncryptedData>;
};

const discoveryMock = vi.hoisted(() => ({
  scan: vi.fn(),
  cancel: vi.fn(),
  clearProgress: vi.fn(),
  progress: undefined as
    | { accountIndex: number; keyIndex: number; keysPerAccount: number; derived: number; matched: number }
    | undefined,
}));
vi.mock(
  "../../../components/StatefulAccounts/usePqKeyDiscovery",
  async importOriginal => ({
    ...(await importOriginal<typeof DiscoveryModule>()),
    usePqKeyDiscovery: () => discoveryMock,
  })
);

vi.mock("../../../components/StatefulAccounts/pqKeyDerivation", () => ({
  deriveRescueKey: vi.fn(
    ({ accountIndex, keyIndex }: { accountIndex: number; keyIndex: number }) => ({
      publicKey: `SLpk-${accountIndex}-${keyIndex}`,
      secretKey: `SLsk-${accountIndex}-${keyIndex}`,
    })
  ),
  deriveKeyringKey: vi.fn(
    ({
      accountIndex,
      scheme,
      keyIndex,
    }: {
      accountIndex: number;
      scheme: string;
      keyIndex: number;
    }) => ({
      publicKey: `${scheme}-${accountIndex}-${keyIndex}`,
      secretKey: `secret-${scheme}-${accountIndex}-${keyIndex}`,
    })
  ),
}));

const decryptMock = vi.hoisted(() => vi.fn());
const encryptMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/crypto", async () => {
  const actual = await vi.importActual<CryptoModule>("@amami/crypto");
  return { ...actual, decrypt: decryptMock, encrypt: encryptMock };
});

import { WalletSecretsModal } from "./WalletSecretsModal";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../../mocks/testUtils";

const PASSWORD = "password123";
const SECRETS = {
  seed: "seed phrase secret",
  address: "address secret key",
  keyring: "keyring secret",
  pending: "pending secret",
  draft: "draft secret",
};

let store: AmamiStore;
let mnemonic: ReturnType<typeof mockMnemonicAccount>;
let secretKeyAccount: SecretKeyAccount;

const renderModal = () =>
  render(
    <Dialog.Root open={true}>
      <Portal>
        <WalletSecretsModal />
      </Portal>
    </Dialog.Root>,
    { store }
  );

const unlock = async (user: ReturnType<typeof userEvent.setup>) => {
  await act(() =>
    user.type(screen.getByTestId("wallet-secrets-password"), PASSWORD)
  );
  await act(() => user.tab());
  await act(() => user.click(screen.getByTestId("wallet-secrets-unlock")));
  await screen.findByText("Seed phrases");
};

const addDerivedKeyring = (
  keys: Array<{ name: string; keyIndex: number }>
) => {
  store.dispatch(
    settingsActions.recordDerivedPqKeys({
      seedFingerPrint: mnemonic.seedFingerPrint,
      keys: keys.map(({ keyIndex }) => ({
        role: "rescue" as const,
        scheme: "slh-dsa-sha2-128s" as const,
        accountIndex: 0,
        keyIndex,
        publicKey: `SLpk-0-${keyIndex}`,
      })),
    })
  );
  store.dispatch(
    accountsActions.setAccountKeyring({
      networkName: "mainnet",
      pkh: mnemonic.address.pkh,
      keyring: {
        keys: keys.map(({ name, keyIndex }) => ({
          name,
          scheme: "slh-dsa-sha2-128s" as const,
          publicKey: `SLpk-0-${keyIndex}`,
        })),
      },
    })
  );
};

beforeEach(async () => {
  store = makeStore();
  const actualCrypto = await vi.importActual<CryptoModule>("@amami/crypto");
  decryptMock.mockReset();
  decryptMock.mockImplementation(actualCrypto.decrypt);
  encryptMock.mockReset();
  encryptMock.mockImplementation(actualCrypto.encrypt);
  mnemonic = mockMnemonicAccount(0, { label: "Seed account" });
  secretKeyAccount = mockSecretKeyAccount(1, "Key account");
  addTestAccount(store, secretKeyAccount);
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: mnemonic.seedFingerPrint,
      accounts: [mnemonic],
      encryptedMnemonic: await encrypt(SECRETS.seed, PASSWORD),
    })
  );
  store.dispatch(
    accountsActions.addSecretKey({
      pkh: secretKeyAccount.address.pkh,
      encryptedSecretKey: await encrypt(SECRETS.address, PASSWORD),
    })
  );
  store.dispatch(
    accountsActions.addKeyringSecretKey({
      networkName: "mainnet",
      pkh: secretKeyAccount.address.pkh,
      keyName: "default",
      encryptedSecretKey: await encrypt(SECRETS.keyring, PASSWORD),
    })
  );
  store.dispatch(
    accountsActions.stagePendingKeyringSecret({
      networkName: "mainnet",
      pkh: secretKeyAccount.address.pkh,
      keyName: "pending",
      encryptedSecretKey: await encrypt(SECRETS.pending, PASSWORD),
      publicKey: "edpkusomekey",
      stagedAt: 1,
    })
  );
});

describe("<WalletSecretsModal />", () => {
  it("requires the wallet password before listing secrets", async () => {
    const user = userEvent.setup();
    renderModal();

    expect(screen.queryByText("Seed phrases")).not.toBeInTheDocument();
    await act(() =>
      user.type(screen.getByTestId("wallet-secrets-password"), PASSWORD)
    );
    await act(() => user.tab());
    await act(() => user.click(screen.getByTestId("wallet-secrets-unlock")));

    expect(await screen.findByText("Seed phrases")).toBeInTheDocument();
    expect(screen.getByText("Secret keys")).toBeInTheDocument();
    expect(screen.getByText("Keyring keys")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.queryByText(SECRETS.seed)).not.toBeInTheDocument();
  });

  it("rejects a wrong password", async () => {
    const user = userEvent.setup();
    renderModal();

    await act(() =>
      user.type(screen.getByTestId("wallet-secrets-password"), "wrong password")
    );
    await act(() => user.tab());
    await act(() => user.click(screen.getByTestId("wallet-secrets-unlock")));

    expect(
      await screen.findByText("Error decrypting data: Invalid password")
    ).toBeInTheDocument();
    expect(screen.queryByText("Seed phrases")).not.toBeInTheDocument();
  });

  it("reveals and hides a single secret", async () => {
    const user = userEvent.setup();
    renderModal();
    await unlock(user);

    const row = screen.getByTestId(`secret-seed:${mnemonic.seedFingerPrint}`);
    await act(() => user.click(within(row).getByRole("button", { name: "Reveal" })));
    const value = await screen.findByTestId(
      `secret-value-seed:${mnemonic.seedFingerPrint}`
    );
    expect(value).toHaveTextContent(SECRETS.seed);
    expect(
      within(value).getByTestId("hover-reveal-overlay")
    ).toHaveClass("backdrop-blur-xs");

    await act(() => user.click(within(row).getByRole("button", { name: "Hide" })));
    await waitFor(() =>
      expect(
        screen.queryByTestId(`secret-value-seed:${mnemonic.seedFingerPrint}`)
      ).not.toBeInTheDocument()
    );
  });

  it("shows a loading state while revealing", async () => {
    const user = userEvent.setup();
    renderModal();
    await unlock(user);
    let resolveDecrypt: (value: string) => void = () => { };
    decryptMock.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveDecrypt = resolve;
        })
    );

    const row = screen.getByTestId(`secret-seed:${mnemonic.seedFingerPrint}`);
    await act(() =>
      user.click(within(row).getByRole("button", { name: "Reveal" }))
    );
    expect(within(row).getByText("Revealing…")).toBeInTheDocument();
    expect(within(row).getByRole("status")).toBeInTheDocument();

    await act(async () => resolveDecrypt(SECRETS.seed));
    expect(await within(row).findByText(SECRETS.seed)).toBeInTheDocument();
  });

  it("marks secrets derived from the account seed", async () => {
    const user = userEvent.setup();
    const derivedPublicKey = "SLpk1derivedFromSeed";
    store.dispatch(
      settingsActions.recordDerivedPqKeys({
        seedFingerPrint: mnemonic.seedFingerPrint,
        keys: [
          {
            role: "rescue",
            scheme: "slh-dsa-sha2-128s",
            accountIndex: 0,
            keyIndex: 0,
            publicKey: derivedPublicKey,
          },
        ],
      })
    );
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: "mainnet",
        pkh: mnemonic.address.pkh,
        keyring: {
          keys: [
            {
              name: "rescue_key",
              scheme: "slh-dsa-sha2-128s",
              publicKey: derivedPublicKey,
            },
          ],
        },
      })
    );
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh: mnemonic.address.pkh,
        keyName: "rescue_key",
        encryptedSecretKey: await encrypt("derived-secret", PASSWORD),
      })
    );
    renderModal();
    await unlock(user);

    expect(
      screen.getByTestId(
        `secret-derived-keyring:mainnet:${mnemonic.address.pkh}:rescue_key`
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(
        `secret-derived-keyring:mainnet:${secretKeyAccount.address.pkh}:default`
      )
    ).not.toBeInTheDocument();

    const badge = screen.getByTestId(
      `secret-derived-keyring:mainnet:${mnemonic.address.pkh}:rescue_key`
    );
    await act(() => user.hover(badge));
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "You don't need to write it down."
    );
  });

  it("shows the scan progress without a cancel button", async () => {
    const user = userEvent.setup();
    let resolveScan: (value: unknown) => void = () => {};
    discoveryMock.scan.mockReset();
    discoveryMock.scan.mockImplementation(
      () =>
        new Promise(resolve => {
          resolveScan = resolve;
        })
    );
    discoveryMock.progress = {
      accountIndex: 0,
      keyIndex: 10,
      keysPerAccount: 60,
      derived: 10,
      matched: 0,
    };
    renderModal();
    await unlock(user);

    await act(() => user.click(screen.getByTestId("wallet-secrets-scan")));

    await waitFor(() =>
      expect(discoveryMock.scan).toHaveBeenCalledWith(
        expect.objectContaining({
          progressBase: { keyIndex: 0, derived: 0, matched: 0 },
          progressTotalKeys: 60,
        })
      )
    );
    await waitFor(() =>
      expect(screen.getByTestId("scan-progress-text")).toHaveTextContent(
        "Account 0 · key 10 of 60"
      )
    );
    expect(
      screen.getByTestId("wallet-secrets-scroll")
    ).not.toContainElement(screen.getByTestId("wallet-secrets-scan-section"));
    expect(
      screen.queryByRole("button", { name: "Cancel" })
    ).not.toBeInTheDocument();

    // The list follows the store while the scan stores new secrets.
    const newSecretId = `keyring:mainnet:${secretKeyAccount.address.pkh}:frozen`;
    await act(async () =>
      store.dispatch(
        accountsActions.addKeyringSecretKey({
          networkName: "mainnet",
          pkh: secretKeyAccount.address.pkh,
          keyName: "frozen",
          encryptedSecretKey: await encrypt("frozen-secret", PASSWORD),
        })
      )
    );
    expect(screen.getByTestId(`secret-${newSecretId}`)).toBeInTheDocument();

    await act(async () =>
      resolveScan({
        accounts: 1,
        derived: 60,
        matched: 0,
        elapsedMs: 1,
      })
    );
    expect(await screen.findByTestId(`secret-${newSecretId}`)).toBeInTheDocument();
  });

  it("shows the encryption progress while recovered keys are stored", async () => {
    const user = userEvent.setup();
    addDerivedKeyring([
      { name: "rescue_key", keyIndex: 0 },
      { name: "backup_key", keyIndex: 1 },
    ]);
    discoveryMock.scan.mockReset();
    discoveryMock.scan.mockResolvedValue({
      accounts: 1,
      derived: 60,
      matched: 2,
      elapsedMs: 1,
    });
    discoveryMock.progress = undefined;
    renderModal();
    await unlock(user);
    const actualCrypto = await vi.importActual<CryptoModule>("@amami/crypto");
    const encrypted = await actualCrypto.encrypt("derived-secret", PASSWORD);
    const resolvers: Array<(value: EncryptedData) => void> = [];
    encryptMock.mockImplementation(
      () =>
        new Promise(resolve => {
          resolvers.push(resolve);
        })
    );

    await act(() => user.click(screen.getByTestId("wallet-secrets-scan")));

    await waitFor(() =>
      expect(screen.getByTestId("recovery-progress-text")).toHaveTextContent(
        "Encrypting recovered keys · 0 of 2"
      )
    );
    expect(
      screen.getByTestId("recovery-progress-bar").firstElementChild
    ).toHaveStyle({ width: "0%" });

    await act(async () => resolvers[0](encrypted));
    await waitFor(() =>
      expect(screen.getByTestId("recovery-progress-text")).toHaveTextContent(
        "Encrypting recovered keys · 1 of 2"
      )
    );
    expect(
      screen.getByTestId("recovery-progress-bar").firstElementChild
    ).toHaveStyle({ width: "50%" });
    expect(
      screen.getByTestId(
        `secret-keyring:mainnet:${mnemonic.address.pkh}:rescue_key`
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(
        `secret-keyring:mainnet:${mnemonic.address.pkh}:backup_key`
      )
    ).not.toBeInTheDocument();
    await waitFor(() => expect(resolvers).toHaveLength(2));

    await act(async () => resolvers[1](encrypted));
    expect(
      await screen.findByTestId("wallet-secrets-scan-summary")
    ).toHaveTextContent("2 recovered");
    expect(
      screen.queryByTestId("recovery-progress-text")
    ).not.toBeInTheDocument();
    expect(
      screen.getByTestId(
        `secret-keyring:mainnet:${mnemonic.address.pkh}:backup_key`
      )
    ).toBeInTheDocument();
  });

  it("stops the scan and the recovery when the modal is closed", async () => {
    const user = userEvent.setup();
    const other = mockMnemonicAccount(2, {
      label: "Other seed account",
      seedFingerPrint: "otherPrint",
    });
    store.dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: "otherPrint",
        accounts: [other],
        encryptedMnemonic: await encrypt("other seed phrase", PASSWORD),
      })
    );
    addDerivedKeyring([{ name: "rescue_key", keyIndex: 0 }]);
    let resolveScan: (value: unknown) => void = () => {};
    discoveryMock.scan.mockReset();
    discoveryMock.scan.mockImplementation(
      () =>
        new Promise(resolve => {
          resolveScan = resolve;
        })
    );
    discoveryMock.progress = undefined;
    const view = renderModal();
    await unlock(user);
    encryptMock.mockClear();

    await act(() => user.click(screen.getByTestId("wallet-secrets-scan")));
    await waitFor(() => expect(discoveryMock.scan).toHaveBeenCalledTimes(1));

    view.unmount();
    await act(async () =>
      resolveScan({
        accounts: 1,
        derived: 60,
        matched: 1,
        elapsedMs: 1,
      })
    );

    expect(encryptMock).not.toHaveBeenCalled();
    expect(discoveryMock.scan).toHaveBeenCalledTimes(1);
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[mnemonic.address.pkh]
    ).toBeUndefined();
  });

  it("keeps one progress bar across every seed", async () => {
    const user = userEvent.setup();
    const other = mockMnemonicAccount(2, {
      label: "Other seed account",
      seedFingerPrint: "otherPrint",
    });
    store.dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: "otherPrint",
        accounts: [other],
        encryptedMnemonic: await encrypt("other seed phrase", PASSWORD),
      })
    );
    discoveryMock.scan.mockReset();
    discoveryMock.scan.mockResolvedValue({
      accounts: 1,
      derived: 60,
      matched: 0,
      elapsedMs: 1,
    });
    discoveryMock.progress = undefined;
    renderModal();
    await unlock(user);

    await act(() => user.click(screen.getByTestId("wallet-secrets-scan")));

    await waitFor(() => expect(discoveryMock.scan).toHaveBeenCalledTimes(2));
    expect(discoveryMock.scan).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        progressBase: { keyIndex: 0, derived: 0, matched: 0 },
        progressTotalKeys: 120,
      })
    );
    expect(discoveryMock.scan).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        progressBase: { keyIndex: 60, derived: 60, matched: 0 },
        progressTotalKeys: 120,
      })
    );
  });

  it("copies a revealed secret by clicking it", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    renderModal();
    await unlock(user);

    const row = screen.getByTestId(`secret-secret:${secretKeyAccount.address.pkh}`);
    await act(() =>
      user.click(within(row).getByRole("button", { name: "Reveal" }))
    );
    const value = await within(row).findByTestId(
      `secret-value-secret:${secretKeyAccount.address.pkh}`
    );
    await act(() => user.click(value));

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(SECRETS.address)
    );
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });
});
