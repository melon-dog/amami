import { type NFTBalance } from "@amami/core";
import { type RawPkh, mockContractAddress, mockImplicitAddress } from "@amami/tezos";

import { NFTGallery } from "./NFTGallery";
import { act, fireEvent, render, screen, userEvent } from "../../mocks/testUtils";
import { mockNFTBalance } from "../../mocks/tokens";

const fixture = (nftsByOwner: Record<RawPkh, NFTBalance[] | undefined>) => (
  <NFTGallery nftsByOwner={nftsByOwner} />
);

const owner = mockImplicitAddress(1).pkh;

const nftsFrom = (...names: string[]) =>
  names.map((name, index) => {
    const nft = mockNFTBalance(mockContractAddress(index % 4).pkh, name, index + 1);
    nft.tokenId = String(index);
    return nft;
  });

const DESKTOP_QUERY = "(min-width: 62rem)";

const mockDesktopViewport = () => {
  window.matchMedia = vi.fn(
    (query: string) =>
      ({
        matches: query === DESKTOP_QUERY,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList
  );
};

describe("NFTGallery", () => {
  it("sorts the nft by lastLevel in descending order", () => {
    const nft1 = mockNFTBalance(mockContractAddress(1).pkh, "nft1", 1);
    const nft2 = mockNFTBalance(mockContractAddress(2).pkh, "nft2", 2);
    const nft3 = mockNFTBalance(mockContractAddress(3).pkh, "nft3", 3);
    const nft4 = mockNFTBalance(mockContractAddress(4).pkh, "nft4", 4);
    const nftsByOwner = {
      [mockImplicitAddress(1).pkh]: [nft1, nft3],
      [mockImplicitAddress(2).pkh]: [nft2, nft4],
    };
    render(fixture(nftsByOwner));

    const nftNames = screen.getAllByTestId("nft-card-name");
    expect(nftNames[0]).toHaveTextContent("nft4");
    expect(nftNames[1]).toHaveTextContent("nft3");
    expect(nftNames[2]).toHaveTextContent("nft2");
    expect(nftNames[3]).toHaveTextContent("nft1");
  });

  it("sorts the nft by id in ascending order if last level is the same", () => {
    const nft1 = mockNFTBalance(mockContractAddress(1).pkh, "nft1", 1, 10);
    const nft2 = mockNFTBalance(mockContractAddress(2).pkh, "nft2", 1, 11);
    const nftsByOwner = {
      [mockImplicitAddress(1).pkh]: [nft1],
      [mockImplicitAddress(2).pkh]: [nft2],
    };
    render(fixture(nftsByOwner));

    const nftNames = screen.getAllByTestId("nft-card-name");
    expect(nftNames[0]).toHaveTextContent("nft1");
    expect(nftNames[1]).toHaveTextContent("nft2");
  });

  it("renders four NFTs per page on compact screens", () => {
    render(
      fixture({ [owner]: nftsFrom("nft1", "nft2", "nft3", "nft4", "nft5", "nft6") })
    );

    expect(screen.getAllByTestId("nft-card")).toHaveLength(4);
    expect(screen.getByText("nft6")).toBeInTheDocument();
    expect(screen.getByText("nft5")).toBeInTheDocument();
    expect(screen.getByText("nft4")).toBeInTheDocument();
    expect(screen.getByText("nft3")).toBeInTheDocument();
    expect(screen.queryByText("nft2")).not.toBeInTheDocument();
    expect(screen.queryByText("nft1")).not.toBeInTheDocument();
    expect(screen.getByTestId("nfts-page-indicator")).toHaveTextContent("1 / 2");
  });

  it("renders eight NFTs per page on desktop", async () => {
    mockDesktopViewport();
    const user = userEvent.setup();
    render(
      fixture({
        [owner]: nftsFrom(
          "nft1",
          "nft2",
          "nft3",
          "nft4",
          "nft5",
          "nft6",
          "nft7",
          "nft8",
          "nft9",
          "nft10"
        ),
      })
    );

    expect(screen.getAllByTestId("nft-card")).toHaveLength(8);
    expect(screen.getByTestId("nfts-page-indicator")).toHaveTextContent("1 / 2");

    await act(() => user.click(screen.getByTestId("nfts-next-page")));

    expect(screen.getAllByTestId("nft-card")).toHaveLength(10);

    fireEvent.animationEnd(screen.getByTestId("nft-gallery-track"));

    expect(screen.getAllByTestId("nft-card")).toHaveLength(2);
    expect(screen.getByText("nft2")).toBeInTheDocument();
    expect(screen.getByText("nft1")).toBeInTheDocument();
  });

  it("slides to the next page and back", async () => {
    const user = userEvent.setup();
    render(
      fixture({ [owner]: nftsFrom("nft1", "nft2", "nft3", "nft4", "nft5", "nft6") })
    );

    await act(() => user.click(screen.getByTestId("nfts-next-page")));

    expect(screen.getAllByTestId("nft-card")).toHaveLength(6);
    expect(screen.getByTestId("nfts-page-indicator")).toHaveTextContent("2 / 2");

    fireEvent.animationEnd(screen.getByTestId("nft-gallery-track"));

    expect(screen.getAllByTestId("nft-card")).toHaveLength(2);
    expect(screen.getByText("nft2")).toBeInTheDocument();
    expect(screen.getByText("nft1")).toBeInTheDocument();
    expect(screen.queryByText("nft6")).not.toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("nfts-prev-page")));
    fireEvent.animationEnd(screen.getByTestId("nft-gallery-track"));

    expect(screen.getAllByTestId("nft-card")).toHaveLength(4);
    expect(screen.getByText("nft6")).toBeInTheDocument();
    expect(screen.getByTestId("nfts-page-indicator")).toHaveTextContent("1 / 2");
  });

  it("disables the page controls at the ends", async () => {
    const user = userEvent.setup();
    render(
      fixture({ [owner]: nftsFrom("nft1", "nft2", "nft3", "nft4", "nft5", "nft6") })
    );

    expect(screen.getByTestId("nfts-prev-page")).toBeDisabled();
    expect(screen.getByTestId("nfts-next-page")).toBeEnabled();

    await act(() => user.click(screen.getByTestId("nfts-next-page")));
    fireEvent.animationEnd(screen.getByTestId("nft-gallery-track"));

    expect(screen.getByTestId("nfts-prev-page")).toBeEnabled();
    expect(screen.getByTestId("nfts-next-page")).toBeDisabled();
  });

  it("doesn't render the page controls for a single page", () => {
    render(fixture({ [owner]: nftsFrom("nft1", "nft2", "nft3", "nft4") }));

    expect(screen.queryByTestId("nfts-prev-page")).not.toBeInTheDocument();
    expect(screen.queryByTestId("nfts-next-page")).not.toBeInTheDocument();
  });

  it("returns to the first page when the selected accounts change", async () => {
    const user = userEvent.setup();
    const nfts = nftsFrom("nft1", "nft2", "nft3", "nft4", "nft5", "nft6");
    const { rerender } = render(fixture({ [owner]: nfts }));

    await act(() => user.click(screen.getByTestId("nfts-next-page")));
    fireEvent.animationEnd(screen.getByTestId("nft-gallery-track"));
    expect(screen.getByTestId("nfts-page-indicator")).toHaveTextContent("2 / 2");

    rerender(fixture({ [mockImplicitAddress(2).pkh]: nfts }));

    expect(screen.getByTestId("nfts-page-indicator")).toHaveTextContent("1 / 2");
    expect(screen.getByText("nft6")).toBeInTheDocument();
  });

  it("clamps the page when the number of NFTs shrinks", async () => {
    const user = userEvent.setup();
    const nfts = nftsFrom("nft1", "nft2", "nft3", "nft4", "nft5", "nft6");
    const { rerender } = render(fixture({ [owner]: nfts }));

    await act(() => user.click(screen.getByTestId("nfts-next-page")));
    fireEvent.animationEnd(screen.getByTestId("nft-gallery-track"));
    expect(screen.getByTestId("nfts-page-indicator")).toHaveTextContent("2 / 2");

    rerender(fixture({ [owner]: nfts.slice(0, 2) }));

    expect(screen.queryByTestId("nfts-page-indicator")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("nft-card")).toHaveLength(2);
    expect(screen.getByText("nft2")).toBeInTheDocument();
  });
});
