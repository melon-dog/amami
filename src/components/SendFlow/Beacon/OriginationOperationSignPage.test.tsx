import {
  BeaconMessageType,
  NetworkType,
  type OperationRequestOutput,
} from "@tezos-x/octez.connect-wallet";
import { executeOperations, mockContractOrigination, mockImplicitAccount } from "@amami/core";
import { WalletClient, useGetSecretKey } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { SHADOWNET, makeToolkit, prettyTezAmount } from "@amami/tezos";
import type { TezosToolkit } from "@taquito/taquito";
import type { BatchWalletOperation } from "@taquito/taquito/dist/types/wallet/batch-operation";

import { OriginationOperationSignPage } from "./OriginationOperationSignPage";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";
import { BeaconResultStep } from "./BeaconResultStep";

const message = {
  id: "messageid",
  type: BeaconMessageType.OperationRequest,
  network: { type: NetworkType.SHADOWNET },
  appMetadata: {},
} as OperationRequestOutput;
const operation = {
  type: "implicit" as const,
  sender: mockImplicitAccount(0),
  signer: mockImplicitAccount(0),
  operations: [mockContractOrigination(0)],
  estimates: [executeParams({ fee: 123 })],
};

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  executeOperations: vi.fn(),
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  makeToolkit: vi.fn(),
}));

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
}));

describe("<OriginationOperationSignPage />", () => {
  it("renders fee", async () => {
    render(<OriginationOperationSignPage message={message} operation={operation} />);

    await waitFor(() => expect(screen.getByText(prettyTezAmount(123))).toBeVisible());
  });

  it("passes correct payload to sign handler", async () => {
    const user = userEvent.setup();
    const testToolkit = {
      signer: {
        publicKeyHash: vi.fn().mockResolvedValue(operation.signer.address.pkh),
      },
    } as unknown as TezosToolkit;

    vi.mocked(makeToolkit).mockImplementation(() => Promise.resolve(testToolkit));
    vi.mocked(useGetSecretKey).mockImplementation(() => () => Promise.resolve("secretKey"));
    vi.mocked(executeOperations).mockResolvedValue({ opHash: "ophash" } as BatchWalletOperation);
    vi.spyOn(WalletClient, "respond").mockResolvedValue();

    render(<OriginationOperationSignPage message={message} operation={operation} />);

    await act(() => user.type(screen.getByLabelText("Password"), "Password"));

    const signButton = screen.getByRole("button", {
      name: "Confirm Transaction",
    });
    await act(() => user.tab());
    await waitFor(() => expect(signButton).toBeEnabled());
    await act(() => user.click(signButton));

    expect(makeToolkit).toHaveBeenCalledWith({
      type: "mnemonic",
      secretKey: "secretKey",
      network: SHADOWNET,
    });
    expect(executeOperations).toHaveBeenCalledWith(operation, testToolkit);

    await waitFor(() =>
      expect(WalletClient.respond).toHaveBeenCalledWith({
        type: BeaconMessageType.OperationResponse,
        id: message.id,
        transactionHash: "ophash",
      })
    );
    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <BeaconResultStep
        appName="the dApp"
        hash="ophash"
        network={SHADOWNET}
        response={{
          type: BeaconMessageType.OperationResponse,
          id: message.id,
          transactionHash: "ophash",
        }}
      />
    );
    await waitFor(() =>
      expect(screen.getByText("The dApp has been notified.")).toBeInTheDocument()
    );
  });
});
