import {
  type ImplicitAccount,
  type MnemonicAccount,
  estimate,
  executeOperations,
  makeAccountOperations,
  makeMultisigApproveOrExecuteOperation,
  mockMnemonicAccount,
  mockMultisigAccount,
} from "@amami/core";
import { type MultisigOperation, multisigPendingOpsFixtures } from "@amami/multisig";
import { type AmamiStore, addTestAccount, makeStore, useGetSecretKey } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { MAINNET, makeToolkit, mockImplicitAddress, parseImplicitPkh } from "@amami/tezos";
import { type TezosToolkit } from "@taquito/taquito";
import type { BatchWalletOperation } from "@taquito/taquito/dist/types/wallet/batch-operation";

import { MultisigPendingOperation } from "./MultisigPendingOperation";
import { act, render, screen, userEvent, waitFor, within } from "../../../../mocks/testUtils";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
  executeOperations: vi.fn(),
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  makeToolkit: vi.fn(),
}));

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
  getAccountDataHooks: () => Promise.resolve("mockkey"),
}));

const MOCK_TEZOS_TOOLKIT = {
  signer: {
    publicKeyHash: async () => "tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3",
  },
} as unknown as TezosToolkit;
const password = "Qwerty123123!23vcxz";
let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  vi.mocked(useGetSecretKey).mockReturnValue(() => Promise.resolve("mockkey"));
  vi.mocked(makeToolkit).mockResolvedValue(MOCK_TEZOS_TOOLKIT as TezosToolkit);
});

describe("<MultisigPendingOperation />", () => {
  it("displays the correct number of approvals", () => {
    const pkh0 = mockImplicitAddress(0);
    const account = { ...mockMultisigAccount(0), threshold: 3 };
    render(
      <MultisigPendingOperation
        operation={{
          id: "1",
          bigmapId: 0,
          rawActions: "action",
          approvals: [pkh0],
        }}
        sender={account}
      />,
      { store }
    );

    expect(screen.getByTestId("approved-approvals-count")).toHaveTextContent("1 of 3");
  });

  it("caps the approved count at the threshold", () => {
    render(
      <MultisigPendingOperation
        operation={{
          id: "1",
          bigmapId: 0,
          rawActions: "action",
          approvals: [mockImplicitAddress(0), mockImplicitAddress(1)],
        }}
        sender={mockMultisigAccount(0)}
      />,
      { store }
    );

    expect(screen.getByTestId("approved-approvals-count")).toHaveTextContent("1 of 1");
  });

  it("User can accomplish a proposal execution", async () => {
    const user = userEvent.setup();
    const account: MnemonicAccount = mockMnemonicAccount(0, {
      address: parseImplicitPkh("tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3"),
    });

    const multisig = { ...mockMultisigAccount(0), signers: [account.address] };

    const operation = makeAccountOperations(account, account, [
      makeMultisigApproveOrExecuteOperation(
        multisig.address,
        "execute",
        multisigPendingOpsFixtures[0].id
      ),
    ]);

    vi.mocked(estimate).mockResolvedValueOnce({
      ...operation,
      estimates: [executeParams()],
      network: MAINNET,
      chainId: "NetX",
    });

    vi.mocked(executeOperations).mockResolvedValue({
      opHash: "mockHash",
    } as BatchWalletOperation);

    addTestAccount(store, account);

    const executablePendingOp: MultisigOperation = multisigPendingOpsFixtures[0];

    render(<MultisigPendingOperation operation={executablePendingOp} sender={multisig} />, {
      store,
    });

    const firstPendingOp = screen.getByTestId(
      "multisig-pending-operation-" + multisigPendingOpsFixtures[0].id
    );

    await act(() => user.click(within(firstPendingOp).getByText("Execute")));

    expect(screen.getByRole("dialog")).toBeInTheDocument();

    expect(vi.mocked(estimate)).toHaveBeenCalledWith(operation, MAINNET);

    await act(() => user.type(screen.getByTestId("password"), password));

    const submitButton = screen.getByRole("button", {
      name: "Execute transaction",
    });
    await act(() => user.tab());
    await waitFor(() => expect(submitButton).toBeEnabled());

    await act(() => user.click(submitButton));

    await screen.findByText("Operation Submitted");

    expect(vi.mocked(executeOperations)).toHaveBeenCalledWith(
      {
        ...operation,
        estimates: [executeParams()],
        network: MAINNET,
        chainId: "NetX",
      },
      MOCK_TEZOS_TOOLKIT
    );
  });

  test("User can accomplish a proposal approval", async () => {
    const user = userEvent.setup();
    const signer: ImplicitAccount = mockMnemonicAccount(0, {
      address: parseImplicitPkh("tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3"),
    });

    const multisig = { ...mockMultisigAccount(0), signers: [signer.address] };

    const operations = makeAccountOperations(signer, signer, [
      makeMultisigApproveOrExecuteOperation(
        multisig.address,
        "approve",
        multisigPendingOpsFixtures[0].id
      ),
    ]);

    vi.mocked(estimate).mockResolvedValueOnce({
      ...operations,
      estimates: [executeParams()],
      network: MAINNET,
      chainId: "NetX",
    });

    vi.mocked(executeOperations).mockResolvedValue({
      opHash: "mockHash",
    } as BatchWalletOperation);

    addTestAccount(store, signer);
    const approvablePendingOp: MultisigOperation = {
      ...multisigPendingOpsFixtures[0],
      approvals: [],
    };
    render(<MultisigPendingOperation operation={approvablePendingOp} sender={multisig} />, {
      store,
    });

    const firstPendingOp = screen.getByTestId(
      "multisig-pending-operation-" + multisigPendingOpsFixtures[0].id
    );
    await act(() => user.click(within(firstPendingOp).getByText("Approve")));

    expect(screen.getByRole("dialog")).toBeInTheDocument();

    expect(vi.mocked(estimate)).toHaveBeenCalledWith(operations, MAINNET);

    await act(() => user.type(screen.getByTestId("password"), password));

    const submitButton = screen.getByRole("button", {
      name: "Approve transaction",
    });
    await act(() => user.tab());
    await waitFor(() => expect(submitButton).toBeEnabled());

    await act(() => user.click(submitButton));

    await screen.findByText("Operation Submitted");

    expect(vi.mocked(executeOperations)).toHaveBeenCalledWith(
      {
        ...operations,
        estimates: [executeParams()],
        network: MAINNET,
        chainId: "NetX",
      },
      MOCK_TEZOS_TOOLKIT
    );
  });
});
