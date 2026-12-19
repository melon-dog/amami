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
  submitUpgradeAccountOperation: vi.fn(),
  waitForViennaOperation: vi.fn(),
}));

import {
  VNET,
  getManagerKey,
  getRpcAccountStates,
  mockBlsPublicKey,
  mockBlsPublicKeyHash,
  mockBlsSecretKey,
  submitUpgradeAccountOperation,
  waitForViennaOperation,
} from "@amami/tezos";

import { UpgradeAccountsModal } from "./UpgradeAccountsModal";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const PASSWORD = "password123";
const ED_SECRET = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";
const ED_PUBLIC = "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
const ED_PKH = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

let store: AmamiStore;
let edAccount: SecretKeyAccount;
let blsAccount: SecretKeyAccount;

beforeEach(async () => {
  store = makeStore();
  store.dispatch(networksActions.setCurrent(VNET));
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
  syncAccountKeyringMock.mockImplementation(async (account: any) => ({
    status: "legacy",
    account,
  }));
  generateViennaKeyMaterialMock.mockReset();
  generateViennaKeyMaterialMock.mockImplementation(
    async (name: string, scheme: string) => ({
      name,
      scheme,
      publicKey: "SLpk1yg5nCRm73NpN4FZY2QzB2m2o3Z6TZwCgbquKLxsvrAGYkkAMA",
      secretKey: "SLsk1dummy",
    })
  );
  vi.mocked(submitUpgradeAccountOperation).mockReset();
  vi.mocked(submitUpgradeAccountOperation).mockResolvedValue({
    opHash: "ooUpgrade",
  } as any);
  vi.mocked(waitForViennaOperation).mockReset();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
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

const startRun = async (user: ReturnType<typeof userEvent.setup>) => {
  await act(() => user.click(screen.getByTestId("upgrade-accounts-continue")));
  await act(() => user.type(screen.getByTestId("password"), PASSWORD));
  await act(() => user.tab());
  const submit = screen.getByTestId("upgrade-accounts-submit");
  await waitFor(() => expect(submit).toBeEnabled());
  await act(() => user.click(submit));
};

describe("<UpgradeAccountsModal />", () => {
  it("upgrades the selected accounts in one run", async () => {
    const user = userEvent.setup();
    renderModal();

    expect(await screen.findByTestId("upgrade-accounts-list")).toBeInTheDocument();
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
    expect(screen.getByTestId("upgrade-accounts-backup")).toHaveTextContent(
      "Download a new Amami backup after this operation"
    );
  });

  it("excludes accounts already initialized on-chain", async () => {
    syncAccountKeyringMock.mockImplementation(async (account: any) =>
      account.address.pkh === ED_PKH
        ? { status: "synced", account, keyring: { keys: [] } }
        : { status: "legacy", account }
    );
    renderModal();

    const list = await screen.findByTestId("upgrade-accounts-list");
    expect(list).toHaveTextContent("BLS account");
    expect(list).not.toHaveTextContent("Ed account");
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

    await screen.findByTestId("upgrade-accounts-list");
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

    await screen.findByTestId("upgrade-accounts-list");
    await startRun(user);

    expect(
      await screen.findByTestId("upgrade-accounts-summary")
    ).toHaveTextContent("1 of 2 accounts upgraded.");
    expect(screen.getByTestId("upgrade-accounts-failed")).toHaveTextContent(
      "RPC unavailable"
    );
    await act(() => user.click(screen.getByTestId("upgrade-accounts-retry")));
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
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
