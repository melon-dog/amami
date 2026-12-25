import {
  type Account,
  estimate,
  mockImplicitAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  mockNativeMultisigAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { multisigPendingOpsFixtures } from "@amami/multisig";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
  multisigsActions,
  networksActions,
} from "@amami/state";
import { VIENNANET, mockPk } from "@amami/tezos";
import { executeParams } from "@amami/test-utils";
import {
  type TzktCombinedOperation,
  getCombinedOperations,
  getRelatedTokenTransfers,
} from "@amami/tzkt";

import { AssetsPanel, parseAssetsPanelTab } from "./AssetsPanel";
import { act, render, screen, userEvent, waitFor, within } from "../../../mocks/testUtils";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
}));

vi.mock("@amami/tzkt", async () => ({
  ...(await vi.importActual("@amami/tzkt")),
  getCombinedOperations: vi.fn(),
  getRelatedTokenTransfers: vi.fn(),
}));

const isAccountRevealedOnChainMock = vi.hoisted(() => vi.fn());
const getNetworkChainIdMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getNetworkChainId: getNetworkChainIdMock,
  isAccountRevealedOnChain: isAccountRevealedOnChainMock,
}));

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  getNetworkChainIdMock.mockReset().mockResolvedValue("NetX");
  isAccountRevealedOnChainMock.mockReset().mockResolvedValue(false);
});

describe("<AssetsPanel />", () => {
  describe("multisig account", () => {
    it("shows a skeleton while operations are loading", async () => {
      let resolveOperations: ((operations: TzktCombinedOperation[]) => void) | undefined;
      const operationsPromise = new Promise<TzktCombinedOperation[]>(resolve => {
        resolveOperations = resolve;
      });
      vi.mocked(getCombinedOperations).mockReturnValue(operationsPromise);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      render(<AssetsPanel account={mockMultisigAccount(0)} nfts={[]} tokens={[]} />, { store });

      expect(await screen.findByTestId("operations-skeleton")).toBeVisible();

      resolveOperations?.([]);
      await waitFor(() =>
        expect(screen.queryByTestId("operations-skeleton")).not.toBeInTheDocument()
      );
    });

    it("hides actions tab when no pending operations", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      const multisigAccount = mockMultisigAccount(0);
      render(<AssetsPanel account={multisigAccount} nfts={[]} tokens={[]} />, { store });
      await screen.findByTestId("account-card-operations-tab");

      expect(screen.queryByTestId("account-card-actions-tab-panel")).not.toBeInTheDocument();
    });

    it("displays actions tab when pending operations are present", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      vi.mocked(estimate).mockResolvedValueOnce({
        type: "implicit",
        operations: [],
        sender: mockImplicitAccount(0),
        signer: mockImplicitAccount(0),
        estimates: [executeParams()],
      });
      const multisig = {
        ...mockMultisigAccount(0),
        pendingOperationsBigmapId: 3,
      };
      store.dispatch(
        multisigsActions.setMultisigs({ multisigs: [multisig], reservedLabels: [] })
      );
      store.dispatch(multisigsActions.setPendingOperations(multisigPendingOpsFixtures));

      render(<AssetsPanel account={multisig} nfts={[]} tokens={[]} />, { store });
      await screen.findByTestId("account-card-operations-tab");

      expect(screen.getByTestId("account-card-actions-tab-panel")).toBeInTheDocument();
    });
  });

  describe("native multisig account", () => {
    it("shows the setup prompt while the multisig is not revealed on chain", async () => {
      const native = mockNativeMultisigAccount(0, { proof: undefined });
      addTestAccount(store, native);
      isAccountRevealedOnChainMock.mockResolvedValue(false);

      render(<AssetsPanel account={native} nfts={[]} tokens={[]} />, { store });

      expect(await screen.findByTestId("continue-native-multisig-setup-button")).toBeVisible();
      expect(isAccountRevealedOnChainMock).toHaveBeenCalledWith(
        native.address.pkh,
        expect.anything()
      );
    });

    it("hides the setup prompt when the multisig is already revealed on chain", async () => {
      const native = mockNativeMultisigAccount(0, { proof: undefined });
      addTestAccount(store, native);
      isAccountRevealedOnChainMock.mockResolvedValue(true);

      render(<AssetsPanel account={native} nfts={[]} tokens={[]} />, { store });

      await waitFor(() =>
        expect(screen.queryByTestId("continue-native-multisig-setup-button")).not.toBeInTheDocument()
      );
      expect(screen.getByTestId("account-card-operations-tab-panel")).toBeVisible();
    });

    it("keeps the setup prompt and resumes the participant wizard for an active setup", async () => {
      const user = userEvent.setup();
      const native = mockNativeMultisigAccount(0, {
        proof: undefined,
        setup: {
          role: "participant",
          stage: "awaiting-ready",
          networkName: "mainnet",
          chainId: "NetX",
        },
      });
      addTestAccount(store, native);
      isAccountRevealedOnChainMock.mockResolvedValue(true);

      render(<AssetsPanel account={native} nfts={[]} tokens={[]} />, { store });

      expect(await screen.findByTestId("continue-native-multisig-setup-button")).toBeVisible();
      expect(screen.getByTestId("native-multisig-prompt-status")).toHaveTextContent(
        "Waiting for final proof"
      );
      await act(() => user.click(screen.getByTestId("continue-native-multisig-setup-button")));
      expect(await screen.findByTestId("native-ready-input")).toBeInTheDocument();
    });

    it("does not query the chain when the local proof exists", async () => {
      const native = mockNativeMultisigAccount(0, { proof: "BLsigProof" });
      addTestAccount(store, native);

      render(<AssetsPanel account={native} nfts={[]} tokens={[]} />, { store });

      await screen.findByTestId("account-card-operations-tab");
      expect(screen.queryByTestId("continue-native-multisig-setup-button")).not.toBeInTheDocument();
      expect(isAccountRevealedOnChainMock).not.toHaveBeenCalled();
    });
  });

  describe("upgrade state", () => {
    const renderPanel = (account: Account) =>
      render(<AssetsPanel account={account} nfts={[]} tokens={[]} />, { store });

    beforeEach(() => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);
    });

    it("offers the upgrade for a classic account on an experimental network", async () => {
      store.dispatch(networksActions.setCurrent(VIENNANET));
      const account = mockMnemonicAccount(0);
      addTestAccount(store, account);

      renderPanel(account);

      expect(await screen.findByTestId("upgrade-pending-card")).toBeVisible();
      expect(screen.getByTestId("upgrade-pending-status")).toHaveTextContent(
        "Action needed"
      );
      expect(screen.getByTestId("upgrade-pending-cta")).toHaveTextContent(
        "Upgrade account"
      );
    });

    it("does not offer the upgrade while the keyring check is pending", async () => {
      store.dispatch(networksActions.setCurrent(VIENNANET));
      const account = mockMnemonicAccount(0);
      addTestAccount(store, account);

      render(
        <AssetsPanel
          account={account}
          isKeyringCheckPending
          nfts={[]}
          tokens={[]}
        />,
        { store }
      );

      expect(await screen.findByTestId("account-card-operations-tab")).toBeVisible();
      expect(screen.queryByTestId("upgrade-pending-card")).not.toBeInTheDocument();
    });

    it("hides the upgrade action on non-experimental networks", async () => {
      const account = mockMnemonicAccount(0);
      addTestAccount(store, account);

      renderPanel(account);

      await screen.findByTestId("account-card-operations-tab");
      expect(screen.queryByTestId("upgrade-pending-card")).not.toBeInTheDocument();
      expect(screen.queryByTestId("account-card-actions-tab")).not.toBeInTheDocument();
    });

    it("shows the rotation card for an upgraded account with a classic default", async () => {
      store.dispatch(networksActions.setCurrent(VIENNANET));
      const account = {
        ...mockSecretKeyAccount(0),
        keyring: {
          keys: [{ name: "default", scheme: "ed25519" as const, publicKey: mockPk(0) }],
        },
      };
      addTestAccount(store, account);

      renderPanel(account);

      expect(await screen.findByTestId("upgrade-pending-card")).toBeVisible();
      expect(screen.getByTestId("upgrade-pending-status")).toHaveTextContent("Pending");
      expect(screen.getByTestId("upgrade-pending-cta")).toHaveTextContent(
        "Rotate signing key"
      );
    });

    it("shows the upgrade card while a rescue key awaits confirmation", async () => {
      store.dispatch(networksActions.setCurrent(VIENNANET));
      const account = mockSecretKeyAccount(0);
      addTestAccount(store, account);
      store.dispatch(
        accountsActions.stagePendingKeyringSecret({
          networkName: VIENNANET.name,
          pkh: account.address.pkh,
          keyName: "rescue_key",
          encryptedSecretKey: { mock: "encrypted" } as any,
          publicKey: mockPk(0),
        })
      );

      renderPanel(account);

      expect(await screen.findByTestId("upgrade-pending-card")).toBeVisible();
      expect(screen.getByText("Upgrade pending")).toBeVisible();
      expect(screen.queryByTestId("upgrade-pending-cta")).not.toBeInTheDocument();
    });
  });

  describe("approvers tab", () => {
    it("shows the approvers of a multisig account", async () => {
      const user = userEvent.setup();
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);
      const multisig = mockMultisigAccount(0);

      render(<AssetsPanel account={multisig} nfts={[]} tokens={[]} />, { store });
      await act(() => user.click(screen.getByTestId("account-card-approvers-tab")));

      const panel = screen.getByTestId("account-card-approvers-tab-panel");
      expect(panel).toBeVisible();
      expect(
        within(panel).getByText(`${multisig.threshold} of ${multisig.signers.length}`)
      ).toBeInTheDocument();
      expect(within(panel).getByTestId("multisig-tag-section")).toBeInTheDocument();
    });

    it("is not offered for implicit accounts", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      render(<AssetsPanel account={mockImplicitAccount(0)} nfts={[]} tokens={[]} />, { store });
      await screen.findByTestId("account-card-operations-tab");

      expect(screen.queryByTestId("account-card-approvers-tab")).not.toBeInTheDocument();
    });
  });

  describe("parseAssetsPanelTab", () => {
    it("maps the legacy pending value to actions", () => {
      expect(parseAssetsPanelTab("pending")).toBe("actions");
      expect(parseAssetsPanelTab("nfts")).toBe("nfts");
      expect(parseAssetsPanelTab("unknown")).toBeUndefined();
      expect(parseAssetsPanelTab(null)).toBeUndefined();
    });
  });

  describe("initial tab", () => {
    it("selects the requested tab instead of the default one", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      render(
        <AssetsPanel account={mockImplicitAccount(0)} initialTab="nfts" nfts={[]} tokens={[]} />,
        { store }
      );
      await screen.findByTestId("account-card-nfts-tab");

      expect(screen.getByTestId("account-card-nfts-tab-panel")).toBeVisible();
      expect(screen.getByTestId("account-card-operations-tab-panel")).not.toBeVisible();
    });
  });
});
