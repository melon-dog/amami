import { mockImplicitAccount, mockMnemonicAccount, mockNFTToken } from "@amami/core";
import {
  addTestAccounts,
  assetsActions,
  assetsSlice,
  makeStore,
  tokensActions,
} from "@amami/state";
import { getCombinedOperations, getRelatedTokenTransfers } from "@amami/tzkt";
import { MAINNET } from "@amami/tezos";

import { HomeView } from "./HomeView";
import { Navigate, Route, Routes, useNavigate } from "react-router";

import {
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../mocks/testUtils";

vi.mock("@amami/tzkt", async () => ({
  ...(await vi.importActual("@amami/tzkt")),
  getCombinedOperations: vi.fn(),
  getRelatedTokenTransfers: vi.fn(),
}));

const HomeRoute = () => (
  <>
    <HomeView />
    <BackButton />
    <NFTsTabButton />
  </>
);

const BackButton = () => {
  const navigate = useNavigate();

  return <button data-testid="browser-back" onClick={() => navigate(-1)} />;
};

const NFTsTabButton = () => {
  const navigate = useNavigate();

  return (
    <button
      data-testid="open-account-nfts-tab"
      onClick={() => navigate(`/home/${mockImplicitAccount(1).address.pkh}?tab=nfts`)}
    />
  );
};

const HomeRoutes = () => (
  <Routes>
    <Route element={<HomeRoute />} path="/home/:ownerPkh?/:nftId?" />
    <Route element={<Navigate replace to="/home" />} path="*" />
  </Routes>
);

const openAccountNFT = async () => {
  const user = userEvent.setup();
  const store = makeStore();
  const account = mockMnemonicAccount(0);
  const nft = mockNFTToken(1, account.address.pkh);
  addTestAccounts(store, [account]);
  store.dispatch(assetsActions.setIsInitialized(true));
  store.dispatch(assetsSlice.actions.updateTokenBalance([nft]));
  store.dispatch(tokensActions.addTokens({ network: MAINNET, tokens: [nft.token] }));
  vi.mocked(getCombinedOperations).mockResolvedValue([]);
  vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

  render(<HomeRoutes />, { store });

  await user.click(screen.getByTestId(`account-tile-${account.address.pkh}`));
  await screen.findByTestId(`account-card-${account.address.pkh}`);
  await user.click(screen.getByTestId("account-card-nfts-tab"));
  await user.click(await screen.findByTestId("nft-link"));
  await screen.findByTestId("nft-drawer-body");

  return { account, user };
};

describe("<HomeView />", () => {
  test("Clicking an account tile displays Account card drawer and marks account as selected", async () => {
    const store = makeStore();
    addTestAccounts(store, [
      mockMnemonicAccount(0),
      mockMnemonicAccount(1),
      mockMnemonicAccount(2),
    ]);
    vi.mocked(getCombinedOperations).mockResolvedValue([]);
    vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

    render(<HomeRoutes />, { store });

    const el = screen.getByTestId("account-tile-" + mockImplicitAccount(1).address.pkh);
    fireEvent.click(el);

    const accountCard = await screen.findByTestId(
      "account-card-" + mockImplicitAccount(1).address.pkh
    );
    await screen.findByTestId("account-tile-" + mockImplicitAccount(1).address.pkh + "-selected");

    expect(accountCard.closest("dialog")).toHaveFocus();
    expect(
      within(screen.getByTestId("account-drawer-header")).getByRole("button", {
        name: "More options",
      })
    ).not.toHaveFocus();

    // The panel, not the card, paints the gradient so it reaches the top and
    // the scrollbar gutter without leaving strips behind.
    expect(accountCard.getAttribute("style")).toBeNull();
    expect(accountCard.parentElement?.getAttribute("style")).toContain("linear-gradient");
  });

  it("opens the account drawer on its NFTs tab from the tile's more NFTs target", async () => {
    const store = makeStore();
    addTestAccounts(store, [
      mockMnemonicAccount(0),
      mockMnemonicAccount(1),
      mockMnemonicAccount(2),
    ]);
    vi.mocked(getCombinedOperations).mockResolvedValue([]);
    vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

    render(<HomeRoutes />, { store });

    fireEvent.click(screen.getByTestId("open-account-nfts-tab"));

    await screen.findByTestId("account-card-" + mockImplicitAccount(1).address.pkh);

    expect(screen.getByTestId("account-card-nfts-tab-panel")).toBeVisible();
    expect(screen.getByTestId("account-card-operations-tab-panel")).not.toBeVisible();
  });

  it("returns to the open account and selected NFTs tab on browser back", async () => {
    const { account, user } = await openAccountNFT();

    expect(screen.getByTestId("account-drawer-account-layer")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    expect(window.location.hash).toContain(`/home/${account.address.pkh}/`);

    fireEvent.click(screen.getByTestId("browser-back"));

    await waitFor(() => {
      expect(screen.getByTestId(`account-card-${account.address.pkh}`)).toBeVisible();
      expect(screen.getByTestId("account-drawer-account-layer")).toHaveAttribute(
        "aria-hidden",
        "false"
      );
      expect(screen.getByTestId("account-card-nfts-tab-panel")).toBeVisible();
      expect(screen.queryByTestId("nft-drawer-body")).not.toBeInTheDocument();
    });

    await user.click(screen.getByTestId("close-drawer-button"));

    await waitFor(() => {
      expect(screen.queryByTestId(`account-card-${account.address.pkh}`)).not.toBeInTheDocument();
    });
  });

  it("returns to the account using the NFT drawer exit control", async () => {
    const { account } = await openAccountNFT();

    fireEvent.click(
      within(screen.getByTestId("nft-drawer-body")).getByRole("button", {
        name: "Back to account",
      })
    );

    await waitFor(() => {
      expect(screen.getByTestId(`account-card-${account.address.pkh}`)).toBeVisible();
      expect(screen.getByTestId("account-card-nfts-tab-panel")).toBeVisible();
      expect(screen.queryByTestId("nft-drawer-body")).not.toBeInTheDocument();
    });
  });

  it("returns to the account when clicking outside the NFT drawer", async () => {
    const { account } = await openAccountNFT();

    fireEvent.click(screen.getByRole("dialog"));

    await waitFor(() => {
      expect(screen.getByTestId(`account-card-${account.address.pkh}`)).toBeVisible();
      expect(screen.getByTestId("account-card-nfts-tab-panel")).toBeVisible();
      expect(screen.queryByTestId("nft-drawer-body")).not.toBeInTheDocument();
    });
  });

  it("closes the account drawer when clicking outside it", async () => {
    const store = makeStore();
    const account = mockMnemonicAccount(0);
    addTestAccounts(store, [account]);
    vi.mocked(getCombinedOperations).mockResolvedValue([]);
    vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

    render(<HomeRoutes />, { store });

    fireEvent.click(screen.getByTestId(`account-tile-${account.address.pkh}`));
    await screen.findByTestId(`account-card-${account.address.pkh}`);
    fireEvent.click(screen.getByRole("dialog"));

    await waitFor(() => {
      expect(screen.queryByTestId(`account-card-${account.address.pkh}`)).not.toBeInTheDocument();
    });
  });
});
