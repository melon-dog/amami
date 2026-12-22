import {
  type AmamiStore,
  type ViennaGeneratedKey,
  generateViennaKeyMaterial,
  makeStore,
  networksActions,
  saveMnemonicTzaAccount,
} from "@amami/state";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getRpcAccountStates: vi.fn(),
}));

import {
  VIENNANET,
  deriveTzaAddress,
  getRpcAccountStates,
  hexToBytes,
} from "@amami/tezos";

import { PendingTzaInitialization } from "./PendingTzaInitialization";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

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
});

const renderCard = () => {
  const account = store.getState().accounts.items[0];
  render(<PendingTzaInitialization account={account} />, { store });
};

describe("<PendingTzaInitialization />", () => {
  it("shows a ready state and opens the initialization wizard", async () => {
    const user = userEvent.setup();
    vi.mocked(getRpcAccountStates).mockResolvedValue([
      rpcAccountState(FUNDED_BALANCE),
    ] as any);
    renderCard();

    expect(await screen.findByTestId("pending-tza-card")).toBeInTheDocument();
    expect(screen.getByTestId("pending-tza-status")).toHaveTextContent(
      "Ready to initialize"
    );
    await act(() => user.click(screen.getByTestId("open-initialize-tza")));

    expect(await screen.findByTestId("initialize-tza-account")).toBeInTheDocument();
  });

  it("offers to restore the keys on another network", async () => {
    store.dispatch(networksActions.setCurrent(VIENNANET));
    renderCard();

    expect(await screen.findByTestId("pending-tza-status")).toHaveTextContent(
      "No local keys"
    );
    expect(screen.getByTestId("pending-recovery-password")).toBeInTheDocument();
    expect(screen.queryByTestId("open-initialize-tza")).not.toBeInTheDocument();
  });

  it("opens the funding step while the address has no funds", async () => {
    const user = userEvent.setup();
    renderCard();

    expect(await screen.findByTestId("pending-tza-status")).toHaveTextContent(
      "Needs funding"
    );
    await act(() => user.click(screen.getByTestId("open-initialize-tza")));

    expect(await screen.findByTestId("tza-address")).toHaveTextContent(pkh);
  });
});
