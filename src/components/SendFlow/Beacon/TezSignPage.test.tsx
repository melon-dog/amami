import {
  BeaconMessageType,
  NetworkType,
  type OperationRequestOutput,
} from "@tezos-x/octez.connect-wallet";
import { executeOperations, mockImplicitAccount, mockTezOperation } from "@amami/core";
import { WalletClient, makeStore, networksActions, useGetSecretKey } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { MAINNET, SHADOWNET, makeToolkit } from "@amami/tezos";
import type { BatchWalletOperation } from "@taquito/taquito/dist/types/wallet/batch-operation";

import { TezSignPage } from "./TezSignPage";
import {
  act,
  dynamicModalContextMock,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";
import { BeaconResultStep } from "./BeaconResultStep";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  executeOperations: vi.fn(),
  makeToolkit: vi.fn(),
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  makeToolkit: vi.fn(),
}));

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
}));

describe("<TezSignPage />", () => {
  it("uses correct network", async () => {
    const store = makeStore();

    const user = userEvent.setup();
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
      operations: [mockTezOperation(0)],
      estimates: [executeParams({ fee: 123 })],
      network: SHADOWNET,
      chainId: "NetX",
    };
    store.dispatch(networksActions.setCurrent(MAINNET));
    vi.mocked(useGetSecretKey).mockImplementation(() => () => Promise.resolve("secretKey"));

    vi.mocked(executeOperations).mockResolvedValue({ opHash: "ophash" } as BatchWalletOperation);
    vi.mocked(makeToolkit).mockResolvedValue({
      signer: {
        publicKeyHash: vi.fn().mockResolvedValue(operation.signer.address.pkh),
      },
    } as any);
    vi.spyOn(WalletClient, "respond").mockResolvedValue();

    render(<TezSignPage message={message} operation={operation} />, { store });

    expect(screen.getByText("Shadownet")).toBeVisible();
    expect(screen.queryByText("Mainnet")).not.toBeInTheDocument();

    const pw = screen.getByLabelText("Password");
    fireEvent.change(pw, { target: { value: "Password" } });
    fireEvent.blur(pw);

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
