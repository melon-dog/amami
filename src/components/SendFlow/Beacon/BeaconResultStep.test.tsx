import {
  BeaconMessageType,
  type OperationResponseInput,
} from "@tezos-x/octez.connect-wallet";
import { WalletClient } from "@amami/state";
import { SHADOWNET } from "@amami/tezos";

import { BeaconResultStep } from "./BeaconResultStep";
import { render, screen, waitFor } from "../../../mocks/testUtils";

const response: OperationResponseInput = {
  type: BeaconMessageType.OperationResponse,
  id: "message-id",
  transactionHash: "ophash",
};

describe("<BeaconResultStep />", () => {
  it("shows the pending state and then the success state", async () => {
    let resolveResponse!: () => void;
    const responsePromise = new Promise<void>(resolve => {
      resolveResponse = resolve;
    });
    const respond = vi.spyOn(WalletClient, "respond").mockReturnValue(responsePromise);

    render(
      <BeaconResultStep
        appName="Uniswap"
        hash="ophash"
        network={SHADOWNET}
        response={response}
      />
    );

    expect(screen.getByText("Notifying Uniswap…")).toBeInTheDocument();
    expect(respond).toHaveBeenCalledWith(response);

    resolveResponse();

    await waitFor(() =>
      expect(screen.getByText("Uniswap has been notified.")).toBeInTheDocument()
    );
    expect(screen.queryByText(/was not notified/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View in TzKT/i })).toHaveAttribute(
      "href",
      `${SHADOWNET.tzktExplorerUrl}/ophash`
    );
  });

  it("shows a warning when the dApp cannot be notified", async () => {
    const respond = vi.spyOn(WalletClient, "respond").mockRejectedValue(new Error("relay down"));

    render(
      <BeaconResultStep
        appName="Uniswap"
        hash="ophash"
        network={SHADOWNET}
        response={response}
      />
    );

    await waitFor(() =>
      expect(screen.getByText(/Uniswap was not notified/i)).toBeInTheDocument()
    );
    expect(respond).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Uniswap has been notified.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "See all Operations" })).toBeInTheDocument();
  });

  it("falls back to the dApp when the app name is missing", async () => {
    vi.spyOn(WalletClient, "respond").mockResolvedValue();

    render(
      <BeaconResultStep
        appName="the dApp"
        hash="ophash"
        network={SHADOWNET}
        response={response}
      />
    );

    await waitFor(() =>
      expect(screen.getByText("The dApp has been notified.")).toBeInTheDocument()
    );
  });
});
