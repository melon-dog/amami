import {
  BeaconMessageType,
  NetworkType,
  type PermissionRequestOutput,
  PermissionScope,
} from "@tezos-x/octez.connect-wallet";
import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, WalletClient, addTestAccounts, makeStore, mockToast } from "@amami/state";
import { Dialog, Portal } from "@amami/components";

import { fireEvent } from "@testing-library/react";

import { PermissionRequestModal } from "./PermissionRequestModal";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const TestComponent = ({ request }: { request: PermissionRequestOutput }) => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <PermissionRequestModal networkName="mainnet" request={request} />
    </Portal>
  </Dialog.Root>
);

const SENDER_ID = "mockSenderId";
const DAPP_NAME = "mockDappName";
const MESSAGE_ID = "mockMessageId";
const SCOPES = [PermissionScope.SIGN];

const request: PermissionRequestOutput = {
  appMetadata: { name: DAPP_NAME, senderId: SENDER_ID },
  id: MESSAGE_ID,
  network: { type: NetworkType.MAINNET },
  scopes: SCOPES,
  senderId: SENDER_ID,
  type: BeaconMessageType.PermissionRequest,
  version: "2",
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccounts(store, [mockMnemonicAccount(1), mockMnemonicAccount(2), mockMnemonicAccount(3)]);
});

describe("<PermissionRequestModal />", () => {
  it("shows the app, the network and the requested permissions", () => {
    render(
      <TestComponent
        request={{
          ...request,
          scopes: [PermissionScope.OPERATION_REQUEST, PermissionScope.SIGN],
        }}
      />,
      { store }
    );

    expect(screen.getByRole("heading", { name: "Permission Request" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: DAPP_NAME })).toBeInTheDocument();
    expect(screen.getByText("Mainnet")).toBeInTheDocument();
    expect(screen.getByText("Request transaction approvals")).toBeInTheDocument();
    expect(screen.getByText("Sign messages")).toBeInTheDocument();
  });

  it("requires the account", async () => {
    render(<TestComponent request={request} />, { store });
    const grantButton = screen.getByRole("button", { name: "Allow" });

    expect(grantButton).toBeDisabled();

    fireEvent.blur(screen.getByLabelText("Connect with"));

    await screen.findByText("Select an account");
  });

  it("allows user to select account and grant permission", async () => {
    const user = userEvent.setup();

    vi.spyOn(WalletClient, "respond").mockResolvedValue(undefined);

    render(<TestComponent request={request} />, { store });

    // select account
    const account = mockMnemonicAccount(1);
    await act(() => user.click(screen.getByLabelText("Connect with")));
    await act(() => user.click(screen.getByTestId(`account-option-${account.address.pkh}`)));

    // grant permission
    const grantButton = screen.getByRole("button", { name: "Allow" });
    expect(grantButton).toBeEnabled();
    await act(() => user.click(grantButton));

    expect(WalletClient.respond).toHaveBeenCalledWith({
      id: MESSAGE_ID,
      network: { type: "mainnet" },
      publicKey: account.pk,
      scopes: SCOPES,
      type: "permission_response",
      walletType: "implicit",
    });
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ status: "success", title: "dApp connected" })
      )
    );
  });

  it("saves new connection to beaconSlice", async () => {
    const user = userEvent.setup();
    vi.spyOn(WalletClient, "respond").mockResolvedValue(undefined);

    render(<TestComponent request={request} />, { store });

    // select account
    const account = mockMnemonicAccount(1);
    await act(() => user.click(screen.getByLabelText("Connect with")));
    await act(() => user.click(screen.getByTestId(`account-option-${account.address.pkh}`)));

    // grant permission
    const grantButton = screen.getByRole("button", { name: "Allow" });
    expect(grantButton).toBeEnabled();
    await act(() => user.click(grantButton));

    expect(store.getState().beacon).toEqual({
      [SENDER_ID]: {
        accountPkh: mockMnemonicAccount(1).address.pkh,
        networkType: NetworkType.MAINNET,
        networkName: "mainnet",
        scopes: SCOPES,
      },
    });
  });
});
