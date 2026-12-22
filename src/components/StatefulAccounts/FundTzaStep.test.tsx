import { type SecretKeyAccount, mockSecretKeyAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
} from "@amami/state";
import { encrypt } from "@amami/crypto";

const walletKey = vi.hoisted(() => ({
  pkh: "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb",
  publicKey: "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn",
  secretKey: "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq",
}));

const estimateOperationsMock = vi.hoisted(() => vi.fn());
vi.mock("../../hooks/useEstimateAccountOperations", () => ({
  useEstimateAccountOperations: () => estimateOperationsMock,
}));

const executeOperationsMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  executeOperations: executeOperationsMock,
}));

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  makeToolkit: vi.fn(),
  waitForViennaOperation: vi.fn(),
}));

import { makeToolkit, waitForViennaOperation } from "@amami/tezos";

import { FundTzaStep } from "./FundTzaStep";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

const PASSWORD = "password123";
const TZA = "tzaaDNZGhmLtn6L9vjPTWyLzQGTyLWrzxNik";

let store: AmamiStore;
let account: SecretKeyAccount;

beforeEach(async () => {
  store = makeStore();
  account = {
    ...mockSecretKeyAccount(0),
    pk: walletKey.publicKey,
    address: { type: "implicit", pkh: walletKey.pkh },
  };
  addTestAccount(store, account);
  store.dispatch(
    accountsActions.addSecretKey({
      pkh: walletKey.pkh,
      encryptedSecretKey: await encrypt(walletKey.secretKey, PASSWORD),
    })
  );
  syncAccountKeyringMock.mockReset();
  syncAccountKeyringMock.mockImplementation(async (item: any) => ({
    status: "legacy",
    account: item,
  }));
  estimateOperationsMock.mockReset();
  estimateOperationsMock.mockImplementation(async (operations: any) => ({
    ...operations,
    estimates: [{ fee: 100, gasLimit: 200, storageLimit: 300 }],
  }));
  executeOperationsMock.mockReset();
  executeOperationsMock.mockResolvedValue({ opHash: "ooFunding" });
  vi.mocked(makeToolkit).mockReset();
  vi.mocked(makeToolkit).mockResolvedValue({
    rpc: {
      getBlockHeader: vi.fn(),
      getRpcUrl: () => "https://rpc.example",
    },
    signer: { publicKeyHash: async () => walletKey.pkh },
  } as any);
  vi.mocked(waitForViennaOperation).mockReset();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
});

describe("<FundTzaStep />", () => {
  it("sends the minimum funding amount from an owned account", async () => {
    const user = userEvent.setup();
    const onRefreshBalance = vi.fn().mockResolvedValue(undefined);
    const onContinue = vi.fn();
    render(
      <FundTzaStep
        balance={0}
        isBalanceLoading={false}
        minimumMutez={500_000}
        onContinue={onContinue}
        onRefreshBalance={onRefreshBalance}
        tzaPkh={TZA}
      />,
      { store }
    );

    expect(screen.getByTestId("tza-minimum-balance")).toHaveTextContent("0.5 tez");
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.tab());
    const sendButton = await screen.findByRole("button", {
      name: "Send funding",
    });
    await waitFor(() => expect(sendButton).toBeEnabled());
    await act(() => user.click(sendButton));

    await waitFor(() =>
      expect(executeOperationsMock).toHaveBeenCalledTimes(1)
    );
    expect(executeOperationsMock.mock.calls[0][0].operations).toEqual([
      expect.objectContaining({
        type: "tez",
        amount: "500000",
        recipient: { type: "implicit", pkh: TZA },
      }),
    ]);
    expect(waitForViennaOperation).toHaveBeenCalledWith(
      expect.anything(),
      "ooFunding"
    );
    expect(onRefreshBalance).toHaveBeenCalledTimes(1);
    expect(onContinue).not.toHaveBeenCalled();
  });

  it("funds externally when the wallet has no other account", () => {
    render(
      <FundTzaStep
        balance={0}
        isBalanceLoading={false}
        minimumMutez={500_000}
        onContinue={vi.fn()}
        onRefreshBalance={vi.fn().mockResolvedValue(undefined)}
        tzaPkh={TZA}
      />,
      { store: makeStore() }
    );

    expect(screen.getByTestId("tza-external-funding")).toBeInTheDocument();
    expect(screen.queryByText("From")).not.toBeInTheDocument();
    expect(screen.queryByText("Send funding")).not.toBeInTheDocument();
  });
});
