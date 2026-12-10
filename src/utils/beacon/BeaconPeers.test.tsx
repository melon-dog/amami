import {
  type ExtendedPeerInfo,
  NetworkType,
  PermissionScope,
} from "@tezos-x/octez.connect-wallet";
import { mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  WalletClient,
  addTestAccounts,
  beaconActions,
  makeStore,
  mockToast,
} from "@amami/state";
import { formatPkh } from "@amami/tezos";

import { BeaconPeers } from "./BeaconPeers";
import { act, render, screen, userEvent, waitFor, within } from "../../mocks/testUtils";

const SCOPES = [PermissionScope.SIGN, PermissionScope.OPERATION_REQUEST];

const connectionInfo = (accountPkh: string, networkType: NetworkType) => ({
  accountPkh,
  networkType,
  networkName: networkType,
  scopes: SCOPES,
});

const connection = (
  dAppId: string,
  accountPkh: string,
  networkType: NetworkType
) => ({
  dAppId,
  ...connectionInfo(accountPkh, networkType),
});

const peersData: ExtendedPeerInfo[] = [
  {
    name: "dApp-1",
    publicKey: "e15835f5b7bb7fae5a3ddbe3c71b3cdd9ee0a5ea2586f04e7669e9040f61810c",
    senderId: "2MqUhvyAJy3UY",
    type: "p2p-pairing-request",
    id: "test-id-1",
    version: "v1",
  },
  {
    name: "dApp-2",
    publicKey: "e15835f5b7bb7fae5a3ddbe3c71b3cdd9ee0a5ea2586f04e7669e9040f61810b",
    senderId: "2UJwaEUy23W3g",
    type: "p2p-pairing-request",
    id: "test-id-2",
    version: "v1.5",
  },
  {
    name: "dApp-3",
    publicKey: "e15835f5b7bb7fae5a3ddbe3c71b3cdd9ee0a5ea2586f04e7669e9040f61810a",
    senderId: "3obHXJP1D8QrB",
    type: "p2p-pairing-request",
    id: "test-id-3",
    version: "v2",
  },
];

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccounts(store, [mockMnemonicAccount(1), mockMnemonicAccount(2)]);
  vi.spyOn(WalletClient, "getPeers").mockResolvedValue(peersData);
});

describe("<BeaconPeers />", () => {
  const getPeerRows = async (): Promise<HTMLElement[]> => {
    render(<BeaconPeers />, { store });

    const rows = await screen.findAllByTestId("peer-row");
    expect(rows).toHaveLength(3);

    return rows;
  };

  describe("list of paired dApps", () => {
    it("shows empty state message when no paired dApps", async () => {
      vi.spyOn(WalletClient, "getPeers").mockResolvedValue([]);
      render(<BeaconPeers />, { store });

      await waitFor(() => {
        expect(screen.getByText("Your dApps will appear here")).toBeInTheDocument();
      });
      expect(screen.queryByTestId("peer-row")).not.toBeInTheDocument();
    });

    it("hides empty state message when paired dApps are present", async () => {
      await getPeerRows();

      expect(screen.queryByText("Your dApps will appear here")).not.toBeInTheDocument();
    });

    it("contains dApp names", async () => {
      const peerRows = await getPeerRows();

      expect(peerRows[0]).toHaveTextContent("dApp-1");
      expect(peerRows[1]).toHaveTextContent("dApp-2");
      expect(peerRows[2]).toHaveTextContent("dApp-3");
    });

    // TODO: shows icons / placeholder icons

    it("shows enabled delete button for each dApp", async () => {
      const peerRows = await getPeerRows();

      peerRows.forEach((peerRow, index) => {
        const deleteButton = within(peerRow).getByRole("button", {
          name: `Remove ${peersData[index].name}`,
        });
        expect(deleteButton).toBeEnabled();
      });
    });

    describe("for saved connections", () => {
      it("displays address pill with acc label if connected acc is present", async () => {
        store.dispatch(
          beaconActions.addConnection(
            connection(
              peersData[1].senderId,
              mockMnemonicAccount(1).address.pkh,
              NetworkType.MAINNET
            )
          )
        );

        const peerRows = await getPeerRows();

        const addressPill = within(peerRows[1]).getByTestId("address-pill-text");
        expect(addressPill).toHaveTextContent(mockMnemonicAccount(1).label);
      });

      it("displays address pill with acc pkh if connected acc was removed", async () => {
        store.dispatch(
          beaconActions.addConnection(
            connection(
              peersData[1].senderId,
              mockMnemonicAccount(5).address.pkh,
              NetworkType.MAINNET
            )
          )
        );

        const peerRows = await getPeerRows();

        const addressPill = within(peerRows[1]).getByTestId("address-pill-text");
        expect(addressPill).toHaveTextContent(formatPkh(mockMnemonicAccount(5).address.pkh));
      });

      it("displays network type from beacon connection request", async () => {
        store.dispatch(
          beaconActions.addConnection(
            connection(
              peersData[2].senderId,
              mockMnemonicAccount(1).address.pkh,
              NetworkType.USHUAIANET
            )
          )
        );

        const peerRows = await getPeerRows();

        const network = within(peerRows[2]).getByTestId("dapp-connection-network");
        expect(network).toHaveTextContent("Ushuaianet");
      });
    });

    describe("for connections without saved info", () => {
      it("hides address pill", async () => {
        const peerRows = await getPeerRows();

        expect(within(peerRows[0]).queryByTestId("address-pill")).not.toBeInTheDocument();
      });

      it("hides network", async () => {
        const peerRows = await getPeerRows();

        expect(
          within(peerRows[0]).queryByTestId("dapp-connection-network")
        ).not.toBeInTheDocument();
      });
    });
  });

  describe("deleting a peer", () => {
    beforeEach(() => {
      vi.spyOn(WalletClient, "removePeer").mockResolvedValue();
    });

    const clickRemove = async (user: ReturnType<typeof userEvent.setup>, peerRow: HTMLElement) => {
      const deleteButton = within(peerRow).getByRole("button", {
        name: `Remove ${peersData[1].name}`,
      });
      await act(() => user.click(deleteButton));
    };

    const confirmRemove = async (user: ReturnType<typeof userEvent.setup>) =>
      act(() => user.click(screen.getByRole("button", { name: "Remove dApp" })));

    it("asks for confirmation before deleting the peer", async () => {
      const user = userEvent.setup();
      const peerRows = await getPeerRows();

      await clickRemove(user, peerRows[1]);

      expect(WalletClient.removePeer).not.toHaveBeenCalled();
      expect(screen.getByRole("heading", { name: "Remove dApp" })).toBeInTheDocument();
    });

    it("doesn't delete the peer if confirmation is cancelled", async () => {
      const user = userEvent.setup();
      const peerRows = await getPeerRows();

      await clickRemove(user, peerRows[1]);
      await act(() => user.click(screen.getByRole("button", { name: "Close" })));

      expect(WalletClient.removePeer).not.toHaveBeenCalled();
    });

    it("sends a delete request through the beacon api after confirmation", async () => {
      const user = userEvent.setup();
      const peerRows = await getPeerRows();

      await clickRemove(user, peerRows[1]);
      await confirmRemove(user);

      expect(WalletClient.removePeer).toHaveBeenCalledWith(peersData[1], true);
    });

    it("removes connection from beaconSlice after confirmation", async () => {
      const user = userEvent.setup();
      [
        connection(
          peersData[0].senderId,
          mockMnemonicAccount(1).address.pkh,
          NetworkType.MAINNET
        ),
        connection(
          peersData[1].senderId,
          mockMnemonicAccount(1).address.pkh,
          NetworkType.SHADOWNET
        ),
        connection(
          peersData[2].senderId,
          mockMnemonicAccount(2).address.pkh,
          NetworkType.CUSTOM
        ),
      ].forEach(connection => {
        store.dispatch(beaconActions.addConnection(connection));
      });
      const peerRows = await getPeerRows();

      await clickRemove(user, peerRows[1]);
      await confirmRemove(user);

      expect(store.getState().beacon).toEqual({
        [peersData[0].senderId]: connectionInfo(
          mockMnemonicAccount(1).address.pkh,
          NetworkType.MAINNET
        ),
        [peersData[2].senderId]: connectionInfo(
          mockMnemonicAccount(2).address.pkh,
          NetworkType.CUSTOM
        ),
      });
    });

    it("shows a success toast after removing the peer", async () => {
      const user = userEvent.setup();
      const peerRows = await getPeerRows();

      await clickRemove(user, peerRows[1]);
      await confirmRemove(user);

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith(
          expect.objectContaining({ status: "success", title: "dApp removed" })
        )
      );
    });

    it("shows an error toast and keeps the peer if removal fails", async () => {
      vi.mocked(WalletClient.removePeer).mockRejectedValue(new Error("network error"));
      const user = userEvent.setup();
      const peerRows = await getPeerRows();

      await clickRemove(user, peerRows[1]);
      await confirmRemove(user);

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith(
          expect.objectContaining({
            description: `Could not remove ${peersData[1].name}. Please try again.`,
            status: "error",
          })
        )
      );
      expect(screen.getByText(peersData[1].name)).toBeInTheDocument();
    });
  });
});
