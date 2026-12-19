import {
  type AmamiStore,
  accountsActions,
  generateTzaAccountMaterial,
  makeStore,
  mockToast,
  prepareTzaAccount,
} from "@amami/state";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

vi.mock("../../hooks/useEstimateAccountOperations", () => ({
  useEstimateAccountOperations: () => vi.fn().mockReturnValue(new Promise(() => {})),
}));

import { CreateTzaAccount } from "./CreateTzaAccount";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getRpcAccountStates: vi.fn(),
  submitInitAccountOperation: vi.fn().mockResolvedValue({ opHash: "ooTza" }),
  waitForViennaOperation: vi.fn().mockResolvedValue(undefined),
}));

import {
  getRpcAccountStates,
  submitInitAccountOperation,
  waitForViennaOperation,
} from "@amami/tezos";

const PASSWORD = "password123";
const FUNDED_BALANCE = 10_000_000;

const rpcAccountState = (balance: number) => ({
  address: "tza",
  balance,
  stakedBalance: 0,
  unstakedBalance: 0,
  delegate: null,
});

const makeDraft = async () => {
  const material = await generateTzaAccountMaterial();
  return prepareTzaAccount({
    material,
    label: "tza Address",
    password: PASSWORD,
  });
};

let store: AmamiStore;

beforeEach(() => {
  mockToast.mockClear();
  store = makeStore();
  syncAccountKeyringMock.mockReset();
  syncAccountKeyringMock.mockImplementation(async (account: any) => ({
    status: "legacy",
    account,
  }));
  vi.mocked(getRpcAccountStates).mockReset();
  vi.mocked(getRpcAccountStates).mockResolvedValue([rpcAccountState(0)]);
  vi.mocked(submitInitAccountOperation).mockClear();
  vi.mocked(submitInitAccountOperation).mockResolvedValue({
    opHash: "ooTza",
  } as any);
  vi.mocked(waitForViennaOperation).mockClear();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
});

describe("<CreateTzaAccount />", () => {
  it("persists an encrypted draft before funding, then initializes and saves the account", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CreateTzaAccount onClose={onClose} />, { store });

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("generate-tza-material")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("generate-tza-material")));

    const addressElement = await screen.findByTestId("tza-address");
    expect(addressElement).toHaveTextContent(/^tza/);
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: expect.stringContaining(
          `Encrypted tza draft saved for this network. Fund the address before initializing. ${KEYRING_BACKUP_NOTICE}`
        ),
        status: "success",
      })
    );
    const draft = store.getState().accounts.tzaDrafts.mainnet;
    expect(draft).toBeDefined();
    expect(store.getState().accounts.items).toHaveLength(0);
    expect(submitInitAccountOperation).not.toHaveBeenCalled();
    expect(screen.getByTestId("tza-balance")).toHaveTextContent("0 tez");
    expect(screen.getByTestId("tza-minimum-balance")).toHaveTextContent("tez");
    expect(screen.queryByTestId("continue-tza-initialize")).not.toBeInTheDocument();

    vi.mocked(getRpcAccountStates).mockResolvedValue([
      rpcAccountState(FUNDED_BALANCE),
    ]);
    await act(() => user.click(screen.getByTestId("refresh-tza-balance")));
    const continueButton = await screen.findByTestId("continue-tza-initialize");
    await act(() => user.click(continueButton));

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("initialize-tza-account")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("initialize-tza-account")));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "tza address initialized!",
        status: "success",
      })
    );
    expect(submitInitAccountOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        keys: expect.arrayContaining([
          expect.objectContaining({ name: "default", scheme: "ml-dsa-44" }),
          expect.objectContaining({
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s",
          }),
        ]),
      })
    );
    expect(waitForViennaOperation).toHaveBeenCalledWith(
      expect.anything(),
      "ooTza"
    );
    const state = store.getState().accounts;
    expect(state.tzaDrafts.mainnet).toBeUndefined();
    expect(state.items).toHaveLength(1);
    const account = state.items[0];
    expect(account.address.pkh.startsWith("tza")).toBe(true);
    expect(account.keyring).toBeUndefined();
    expect(
      state.keyrings.mainnet?.[account.address.pkh]?.keyring.keys.map(
        key => key.name
      )
    ).toEqual(["default", "rescue_key"]);
    expect(state.secretKeys[account.address.pkh]).toBeDefined();
    expect(
      state.keyringSecretKeys.mainnet?.[account.address.pkh]?.rescue_key
    ).toBeDefined();
  });

  it("resumes a funded draft directly at initialization", async () => {
    const draft = await makeDraft();
    store.dispatch(
      accountsActions.saveTzaDraft({ networkName: "mainnet", draft })
    );
    vi.mocked(getRpcAccountStates).mockResolvedValue([
      rpcAccountState(FUNDED_BALANCE),
    ]);

    render(<CreateTzaAccount onClose={vi.fn()} />, { store });

    expect(await screen.findByTestId("initialize-tza-account")).toBeInTheDocument();
    expect(screen.queryByTestId("tza-address")).not.toBeInTheDocument();
  });

  it("blocks initialization until the saved draft is funded", async () => {
    const draft = await makeDraft();
    store.dispatch(
      accountsActions.saveTzaDraft({ networkName: "mainnet", draft })
    );

    render(<CreateTzaAccount onClose={vi.fn()} />, { store });

    expect(await screen.findByTestId("tza-address")).toBeInTheDocument();
    expect(screen.queryByTestId("initialize-tza-account")).not.toBeInTheDocument();
    expect(screen.queryByTestId("continue-tza-initialize")).not.toBeInTheDocument();
    expect(screen.getByTestId("refresh-tza-balance")).toBeInTheDocument();
  });

  it("recovers a draft whose Init_account was already included before saving", async () => {
    const draft = await makeDraft();
    store.dispatch(
      accountsActions.saveTzaDraft({ networkName: "mainnet", draft })
    );
    vi.mocked(getRpcAccountStates).mockResolvedValue([
      rpcAccountState(FUNDED_BALANCE),
    ]);
    syncAccountKeyringMock.mockResolvedValueOnce({
      status: "synced",
      account: draft.account,
      keyring: draft.account.keyring,
    });
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<CreateTzaAccount onClose={onClose} />, { store });

    const recoverButton = await screen.findByTestId("recover-tza-account");
    await act(() => user.click(recoverButton));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "Recovered the already initialized tza address.",
        status: "success",
      })
    );
    expect(submitInitAccountOperation).not.toHaveBeenCalled();
    expect(store.getState().accounts.tzaDrafts.mainnet).toBeUndefined();
    const stored = store.getState().accounts.items.find(
      item => item.address.pkh === draft.account.address.pkh
    );
    expect(stored).toBeDefined();
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        draft.account.address.pkh
      ]?.rescue_key
    ).toBeDefined();
  });

  it("resumes a saved draft and can discard it", async () => {
    const user = userEvent.setup();
    const draft = await makeDraft();
    store.dispatch(
      accountsActions.saveTzaDraft({ networkName: "mainnet", draft })
    );
    render(<CreateTzaAccount onClose={vi.fn()} />, { store });

    expect(await screen.findByTestId("tza-address")).toHaveTextContent(
      draft.account.address.pkh
    );
    await act(() => user.click(screen.getByTestId("discard-tza-draft")));
    await waitFor(() =>
      expect(store.getState().accounts.tzaDrafts.mainnet).toBeUndefined()
    );
    expect(screen.getByTestId("generate-tza-material")).toBeInTheDocument();
  });
});
