import {
  type AmamiStore,
  type ViennaGeneratedKey,
  generateViennaKeyMaterial,
  makeStore,
  saveMnemonicTzaAccount,
} from "@amami/state";
import { type MnemonicAccount, type PendingTzaInit } from "@amami/core";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getRpcAccountStates: vi.fn(),
  submitInitAccountOperation: vi.fn().mockResolvedValue({ opHash: "ooTza" }),
  waitForViennaOperation: vi.fn().mockResolvedValue(undefined),
}));

import {
  deriveTzaAddress,
  getRpcAccountStates,
  hexToBytes,
  submitInitAccountOperation,
  waitForViennaOperation,
} from "@amami/tezos";

import { InitializeTzaAccountModal } from "./InitializeTzaAccountModal";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const PASSWORD = "password123";
const FUNDED_BALANCE = 100_000_000;
const SALT = "000102030405060708090a0b0c0d0e0f";

let store: AmamiStore;
let keys: ViennaGeneratedKey[];
let pkh: string;

const rpcAccountState = (balance: number) => ({
  address: "tza",
  balance,
  stakedBalance: 0,
  unstakedBalance: 0,
  delegate: null,
});

beforeAll(async () => {
  keys = [
    await generateViennaKeyMaterial("default", "ml-dsa-44"),
    await generateViennaKeyMaterial("rescue_key", "slh-dsa-sha2-128s"),
  ];
  pkh = deriveTzaAddress(
    keys.map(({ name, publicKey }) => ({ name, publicKey })),
    hexToBytes(SALT)
  );
});

beforeEach(async () => {
  store = makeStore();
  await store.dispatch(
    saveMnemonicTzaAccount({
      mnemonic: "test mnemonic",
      label: "Pending tza",
      keys,
      salt: SALT,
      derivationPath: "44'/1729'/0'/0'",
      derivationPathTemplate: "44'/1729'/?'/0'",
      seedFingerPrint: "mockPrint",
      password: PASSWORD,
      networkName: "mainnet",
    }) as any
  );
  syncAccountKeyringMock.mockReset();
  syncAccountKeyringMock.mockImplementation(async (item: any) => ({
    status: "legacy",
    account: item,
  }));
  vi.mocked(getRpcAccountStates).mockReset();
  vi.mocked(getRpcAccountStates).mockResolvedValue([rpcAccountState(0)] as any);
  vi.mocked(submitInitAccountOperation).mockClear();
  vi.mocked(submitInitAccountOperation).mockResolvedValue({ opHash: "ooTza" } as any);
  vi.mocked(waitForViennaOperation).mockClear();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
});

const renderModal = () => {
  const account = store.getState().accounts.items[0] as MnemonicAccount & {
    pendingInit: PendingTzaInit;
  };
  render(<InitializeTzaAccountModal account={account} />, { store });
};

describe("<InitializeTzaAccountModal />", () => {
  it("renders inside a dialog container", () => {
    renderModal();

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Close")).toBeInTheDocument();
  });

  it("initializes a funded pending account", async () => {
    const user = userEvent.setup();
    vi.mocked(getRpcAccountStates).mockResolvedValue([
      rpcAccountState(FUNDED_BALANCE),
    ] as any);
    renderModal();

    const submit = await screen.findByTestId("initialize-tza-account");
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.tab());
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    await waitFor(() => expect(submitInitAccountOperation).toHaveBeenCalled());
    expect(waitForViennaOperation).toHaveBeenCalledWith(
      expect.anything(),
      "ooTza"
    );
    expect(store.getState().accounts.items[0]).not.toHaveProperty("pendingInit");
  });

  it("recovers an account that was already initialized on-chain", async () => {
    const user = userEvent.setup();
    vi.mocked(getRpcAccountStates).mockResolvedValue([
      rpcAccountState(FUNDED_BALANCE),
    ] as any);
    syncAccountKeyringMock.mockResolvedValue({
      status: "synced",
      keyring: store.getState().accounts.keyrings.mainnet?.[pkh]?.keyring,
    });
    renderModal();

    const recover = await screen.findByTestId("recover-tza-account");
    await act(() => user.click(recover));

    // The drawer stays open: the same address becomes a regular account.
    await waitFor(() =>
      expect(store.getState().accounts.items[0]).not.toHaveProperty(
        "pendingInit"
      )
    );
    expect(submitInitAccountOperation).not.toHaveBeenCalled();
  });

  it("does not offer to discard an account that holds funds", async () => {
    vi.mocked(getRpcAccountStates).mockResolvedValue([
      rpcAccountState(FUNDED_BALANCE),
    ] as any);
    renderModal();

    await screen.findByTestId("initialize-tza-account");
    expect(screen.queryByTestId("discard-pending-tza")).not.toBeInTheDocument();
  });

  it("discards an unfunded pending account", async () => {
    const user = userEvent.setup();
    renderModal();

    const discard = await screen.findByTestId("discard-pending-tza");
    await act(() => user.click(discard));

    await waitFor(() => expect(store.getState().accounts.items).toHaveLength(0));
  });
});
