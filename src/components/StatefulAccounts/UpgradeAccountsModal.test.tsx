import { type SecretKeyAccount, mockBlsSecretKeyAccount, mockSecretKeyAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
  networksActions,
} from "@amami/state";
import { encrypt } from "@amami/crypto";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
const generateViennaKeyMaterialMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
  generateViennaKeyMaterial: generateViennaKeyMaterialMock,
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getManagerKey: vi.fn(),
  getRpcAccountStates: vi.fn(),
  submitKeyringChangeOperation: vi.fn(),
  submitUpgradeAccountOperation: vi.fn(),
  waitForViennaOperation: vi.fn(),
}));

import {
  VIENNANET,
  getManagerKey,
  getRpcAccountStates,
  mockBlsPublicKey,
  mockBlsPublicKeyHash,
  mockBlsSecretKey,
  submitKeyringChangeOperation,
  submitUpgradeAccountOperation,
  waitForViennaOperation,
} from "@amami/tezos";

import { UpgradeAccountsModal } from "./UpgradeAccountsModal";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../mocks/testUtils";

const PASSWORD = "password123";
const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const ED_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

let store: AmamiStore;
let edAccount: SecretKeyAccount;
let blsAccount: SecretKeyAccount;

beforeEach(async () => {
  store = makeStore();
  store.dispatch(networksActions.setCurrent(VIENNANET));
  edAccount = {
    ...mockSecretKeyAccount(0),
    label: "Ed account",
    pk: ED_PUBLIC,
    address: { type: "implicit", pkh: ED_PKH },
  };
  blsAccount = mockBlsSecretKeyAccount("BLS account");
  addTestAccount(store, edAccount);
  addTestAccount(store, blsAccount);
  store.dispatch(
    accountsActions.addSecretKey({
      pkh: ED_PKH,
      encryptedSecretKey: await encrypt(ED_SECRET, PASSWORD),
    })
  );
  store.dispatch(
    accountsActions.addSecretKey({
      pkh: mockBlsPublicKeyHash,
      encryptedSecretKey: await encrypt(mockBlsSecretKey, PASSWORD),
    })
  );
  syncAccountKeyringMock.mockReset();
  // Accounts without an embedded keyring are not stateful yet; the rotation
  // which follows the upgrade receives the freshly installed interim keyring.
  syncAccountKeyringMock.mockImplementation(async (account: any) => {
    if (!account.keyring) {
      return { status: "legacy", account };
    }
    return { status: "synced", keyring: account.keyring, account };
  });
  generateViennaKeyMaterialMock.mockReset();
  generateViennaKeyMaterialMock.mockImplementation(
    async (name: string, scheme: string) => ({
      name,
      scheme,
      publicKey:
        scheme === "ml-dsa-44"
          ? "mdpk1dummy"
          : "SLpk1yg5nCRm73NpN4FZY2QzB2m2o3Z6TZwCgbquKLxsvrAGYkkAMA",
      secretKey: scheme === "ml-dsa-44" ? "mdsk1dummy" : "SLsk1dummy",
    })
  );
  vi.mocked(submitUpgradeAccountOperation).mockReset();
  vi.mocked(submitUpgradeAccountOperation).mockResolvedValue({
    opHash: "ooUpgrade",
  } as any);
  vi.mocked(waitForViennaOperation).mockReset();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
  vi.mocked(submitKeyringChangeOperation).mockReset();
  vi.mocked(submitKeyringChangeOperation).mockResolvedValue({
    opHash: "ooRotate",
  } as any);
  vi.mocked(getManagerKey).mockReset();
  vi.mocked(getManagerKey).mockResolvedValue(ED_PUBLIC);
  vi.mocked(getRpcAccountStates).mockReset();
  vi.mocked(getRpcAccountStates).mockImplementation(async pkhs =>
    pkhs.map(address => ({
      address,
      balance: 100_000_000,
      stakedBalance: 0,
      unstakedBalance: 0,
      delegate: null,
    }))
  );
});

const renderModal = () => render(<UpgradeAccountsModal />, { store });

/** Accounts without a seed need an explicit opt-in for a random tz5 key. */
const acceptRandomTz5 = async (user: ReturnType<typeof userEvent.setup>) => {
  const checkbox = screen.queryByTestId("random-tz5-checkbox");
  if (checkbox) {
    await act(() => user.click(checkbox));
  }
};

const goToSelect = async (user: ReturnType<typeof userEvent.setup>) =>
  act(() => user.click(screen.getByTestId("upgrade-accounts-intro-continue")));

const startRun = async (user: ReturnType<typeof userEvent.setup>) => {
  // The fixture accounts have no seed phrase, so they need the shared source.
  await act(() => user.click(screen.getByTestId("rescue-key-source-random")));
  await goToSelect(user);
  await act(() => user.click(screen.getByTestId("upgrade-accounts-continue")));
  await act(() => user.type(screen.getByTestId("password"), PASSWORD));
  const randomTz5 = screen.queryByTestId("random-tz5-checkbox");
  if (randomTz5) {
    await act(() => user.click(randomTz5));
  }
  await act(() => user.tab());
  const submit = screen.getByTestId("upgrade-accounts-submit");
  await waitFor(() => expect(submit).toBeEnabled());
  await act(() => user.click(submit));
};

describe("<UpgradeAccountsModal />", () => {
  it("explains what the upgrade does before selecting accounts", async () => {
    const user = userEvent.setup();
    renderModal();

    expect(screen.getByTestId("upgrade-benefit-address")).toHaveTextContent(
      "Keep your address"
    );
    expect(screen.getByTestId("upgrade-benefit-rescue")).toHaveTextContent(
      "Post-quantum rescue key"
    );
    expect(
      screen.getByText(/The rescue key is not a wallet backup/)
    ).toBeInTheDocument();
    expect(screen.getByTestId("network")).toHaveTextContent("Viennanet");

    await goToSelect(user);

    expect(await screen.findByTestId("upgrade-accounts-list")).toBeInTheDocument();
  });

  it("shows a loading state while preparing the upgrades", async () => {
    let resolveKey: (value: any) => void = () => {};
    generateViennaKeyMaterialMock.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveKey = resolve;
        })
    );
    const user = userEvent.setup();
    renderModal();

    await act(() => user.click(screen.getByTestId("rescue-key-source-random")));
    await goToSelect(user);
    await act(() =>
      user.click(screen.getByTestId("upgrade-accounts-continue"))
    );

    const submit = screen.getByTestId("upgrade-accounts-submit");
    expect(submit).toBeDisabled();
    expect(within(submit).getByRole("status")).toBeInTheDocument();
    expect(screen.getByTestId(`upgrade-account-${ED_PKH}`)).toHaveTextContent(
      "Preparing…"
    );

    await act(async () => {
      resolveKey({
        name: "rescue_key",
        scheme: "slh-dsa-sha2-128s",
        publicKey: "SLpk1yg5nCRm73NpN4FZY2QzB2m2o3Z6TZwCgbquKLxsvrAGYkkAMA",
        secretKey: "SLsk1dummy",
      });
    });
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    await waitFor(() => expect(submit).toBeEnabled());
  });

  it("marks each account as it is prepared", async () => {
    let resolveKey: (value: any) => void = () => {};
    generateViennaKeyMaterialMock.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveKey = resolve;
        })
    );
    const user = userEvent.setup();
    renderModal();

    await act(() => user.click(screen.getByTestId("rescue-key-source-random")));
    await goToSelect(user);
    await act(() =>
      user.click(screen.getByTestId("upgrade-accounts-continue"))
    );

    const prepared = () => screen.getByTestId(`upgrade-account-${ED_PKH}`);
    const waiting = () =>
      screen.getByTestId(`upgrade-account-${mockBlsPublicKeyHash}`);
    expect(prepared()).toHaveTextContent("Preparing…");
    expect(waiting()).toHaveTextContent("Waiting");

    await act(async () => {
      resolveKey({
        name: "rescue_key",
        scheme: "slh-dsa-sha2-128s",
        publicKey: "SLpk1yg5nCRm73NpN4FZY2QzB2m2o3Z6TZwCgbquKLxsvrAGYkkAMA",
        secretKey: "SLsk1dummy",
      });
    });

    await waitFor(() => expect(prepared()).toHaveTextContent("Ready to upgrade"));
  });

  it("lets the user choose the rescue key source", async () => {
    const user = userEvent.setup();
    renderModal();

    expect(screen.getByTestId("rescue-key-source-seed")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("rescue-key-source-details")).toHaveTextContent(
      "Each address derives its own rescue key from its seed"
    );
    expect(screen.queryByTestId("key-source-warning")).not.toBeInTheDocument();
    expect(screen.getByText(/each one gets its own rescue key/)).toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("rescue-key-source-random")));

    expect(screen.getByTestId("rescue-key-source-details")).toHaveTextContent(
      "One random rescue key shared by every selected account"
    );
    expect(screen.getByTestId("key-source-warning")).toBeInTheDocument();
    expect(
      screen.queryByText(/each one gets its own rescue key/)
    ).not.toBeInTheDocument();
    expect(screen.getByText(/they all share one rescue key/)).toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("rescue-key-source-custom")));

    expect(screen.getByTestId("custom-rescue-key-input")).toBeInTheDocument();
    expect(screen.getByTestId("rescue-key-source-details")).toHaveTextContent(
      "One rescue key you already hold offline"
    );
    expect(screen.getByTestId("upgrade-accounts-intro-continue")).toBeDisabled();
  });

  it("counts the accounts while checking them", async () => {
    const resolvers: Array<() => void> = [];
    syncAccountKeyringMock.mockImplementation(
      (account: any) =>
        new Promise(resolve => {
          resolvers.push(() => resolve({ status: "legacy", account }));
        })
    );
    const user = userEvent.setup();
    renderModal();
    await goToSelect(user);

    expect(await screen.findByTestId("upgrade-accounts-checking")).toHaveTextContent(
      "0 / 2"
    );
    await act(async () => resolvers[0]());
    expect(screen.getByTestId("upgrade-accounts-checking")).toHaveTextContent(
      "1 / 2"
    );
    await act(async () => resolvers[1]());
    expect(await screen.findByTestId("upgrade-accounts-list")).toBeInTheDocument();
  });

  it("marks addresses without a seed as failed in Seed mode", async () => {
    const user = userEvent.setup();
    renderModal();

    await goToSelect(user);
    await act(() =>
      user.click(screen.getByTestId("upgrade-accounts-continue"))
    );
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    const submit = screen.getByTestId("upgrade-accounts-submit");
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    expect(
      await screen.findByTestId("upgrade-accounts-failed")
    ).toHaveTextContent("This address has no seed phrase");
    expect(submitUpgradeAccountOperation).not.toHaveBeenCalled();
    expect(await screen.findByTestId("upgrade-accounts-summary")).toHaveTextContent(
      "0 of 2 accounts upgraded."
    );
  });

  it("reuses one rescue key for every account when enabled", async () => {
    const user = userEvent.setup();
    renderModal();

    await startRun(user);

    await screen.findByTestId("upgrade-accounts-summary");
    expect(
      generateViennaKeyMaterialMock.mock.calls.filter(
        ([, scheme]) => scheme === "slh-dsa-sha2-128s"
      )
    ).toHaveLength(1);
    const rescueKeys = vi
      .mocked(submitUpgradeAccountOperation)
      .mock.calls.map(call => call[0].rescueKey.publicKey);
    expect(rescueKeys).toHaveLength(2);
    expect(new Set(rescueKeys).size).toBe(1);
  });

  it("upgrades the selected accounts in one run", async () => {
    const user = userEvent.setup();
    renderModal();

    await startRun(user);

    expect(
      await screen.findByTestId("upgrade-accounts-summary")
    ).toHaveTextContent("2 of 2 accounts upgraded.");
    expect(submitUpgradeAccountOperation).toHaveBeenCalledTimes(2);
    expect(submitUpgradeAccountOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        account: ED_PKH,
        acknowledgmentKey: expect.objectContaining({ scheme: "ed25519" }),
      })
    );
    expect(submitUpgradeAccountOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        account: mockBlsPublicKeyHash,
        publicKey: mockBlsPublicKey,
        acknowledgmentKey: expect.objectContaining({ scheme: "bls" }),
      })
    );
    // The address key survives the rotation: native multisig still signs with it.
    expect(store.getState().accounts.secretKeys[ED_PKH]).toBeDefined();
    expect(screen.getByTestId("upgrade-accounts-backup")).toHaveTextContent(
      "Download a new Amami backup after this operation"
    );
    expect(screen.getByTestId("upgrade-accounts-checklist")).toHaveTextContent(
      "Your address stays the same."
    );
    expect(
      screen.getByTestId("upgrade-accounts-checklist")
    ).toHaveTextContent("Your signing key is now post-quantum (tz5).");
    expect(
      screen.getByTestId("upgrade-success-secrets")
    ).toBeInTheDocument();
  });

  it("marks a completed account with a check", async () => {
    let resolvePending: () => void = () => {};
    let calls = 0;
    vi.mocked(waitForViennaOperation).mockImplementation(() => {
      calls += 1;
      // Second account's upgrade wait: keep it running after the first is done.
      if (calls === 3) {
        return new Promise<void>(resolve => {
          resolvePending = resolve;
        });
      }
      return Promise.resolve();
    });
    const user = userEvent.setup();
    renderModal();

    await startRun(user);

    expect(
      await screen.findByTestId("upgrade-account-done-check")
    ).toBeInTheDocument();

    await waitFor(() => expect(calls).toBe(3));
    await act(async () => resolvePending());
    expect(
      await screen.findByTestId("upgrade-accounts-summary")
    ).toHaveTextContent("2 of 2 accounts upgraded.");
  });

  it("excludes accounts already initialized on-chain", async () => {
    syncAccountKeyringMock.mockImplementation(async (account: any) =>
      account.address.pkh === ED_PKH
        ? { status: "synced", account, keyring: { keys: [] } }
        : { status: "legacy", account }
    );
    const user = userEvent.setup();
    renderModal();

    await goToSelect(user);
    const list = await screen.findByTestId("upgrade-accounts-list");
    expect(list).toHaveTextContent("BLS account");
    expect(list).not.toHaveTextContent("Ed account");
  });

  it("keeps stateful accounts with an insecure default key", async () => {
    syncAccountKeyringMock.mockImplementation(async (account: any) => ({
      status: "synced",
      account,
      keyring: {
        keys: [
          { name: "default", scheme: "ed25519", publicKey: account.pk },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s",
            publicKey: "SLpk1yg5nCRm73NpN4FZY2QzB2m2o3Z6TZwCgbquKLxsvrAGYkkAMA",
          },
        ],
      },
    }));
    const user = userEvent.setup();
    renderModal();

    await goToSelect(user);

    const list = await screen.findByTestId("upgrade-accounts-list");
    expect(list).toHaveTextContent("Ed account");
    expect(list).toHaveTextContent("BLS account");
  });

  it("flags accounts without enough balance", async () => {
    vi.mocked(getRpcAccountStates).mockImplementation(async pkhs =>
      pkhs.map(address => ({
        address,
        balance: address === ED_PKH ? 0 : 100_000_000,
        stakedBalance: 0,
        unstakedBalance: 0,
        delegate: null,
      }))
    );
    const user = userEvent.setup();
    renderModal();

    await act(() => user.click(screen.getByTestId("rescue-key-source-random")));
    await goToSelect(user);
    await act(() =>
      user.click(screen.getByTestId("upgrade-accounts-continue"))
    );

    expect(
      await screen.findByTestId(`upgrade-account-shortfall-${ED_PKH}`)
    ).toHaveTextContent(/Needs .* tez more\./);
    expect(
      screen.queryByTestId(
        `upgrade-account-shortfall-${mockBlsPublicKeyHash}`
      )
    ).not.toBeInTheDocument();
  });

  it("retries failed accounts and keeps completed results", async () => {
    vi.mocked(submitUpgradeAccountOperation)
      .mockRejectedValueOnce(new Error("RPC unavailable"))
      .mockResolvedValue({ opHash: "ooUpgrade" } as any);
    const user = userEvent.setup();
    renderModal();

    await startRun(user);

    expect(
      await screen.findByTestId("upgrade-accounts-summary")
    ).toHaveTextContent("1 of 2 accounts upgraded.");
    expect(screen.getByTestId("upgrade-accounts-failed")).toHaveTextContent(
      "RPC unavailable"
    );
    await act(() => user.click(screen.getByTestId("upgrade-accounts-retry")));
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await acceptRandomTz5(user);
    await act(() => user.tab());
    const submit = screen.getByTestId("upgrade-accounts-submit");
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    await waitFor(() =>
      expect(screen.getByTestId("upgrade-accounts-summary")).toHaveTextContent(
        "2 of 2 accounts upgraded."
      )
    );
    expect(submitUpgradeAccountOperation).toHaveBeenCalledTimes(3);
  });
});
