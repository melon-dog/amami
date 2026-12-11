import { type NFTBalance } from "@amami/core";
import { type RawPkh, mockContractAddress, mockImplicitAddress } from "@amami/tezos";

import { NFTGallery } from "./NFTGallery";
import { fireEvent, render, screen } from "../../mocks/testUtils";
import { mockNFTBalance } from "../../mocks/tokens";

const fixture = (nftsByOwner: Record<RawPkh, NFTBalance[] | undefined>) => (
  <NFTGallery nftsByOwner={nftsByOwner} />
);

const owner = mockImplicitAddress(1).pkh;

const nftsFrom = (count: number) =>
  Array.from({ length: count }, (_, index) => {
    const nft = mockNFTBalance(mockContractAddress(index % 4).pkh, `nft${index + 1}`, index + 1);
    nft.tokenId = String(index);
    return nft;
  });

const scrollNearBottom = () => {
  const gallery = screen.getByTestId("nft-gallery");
  Object.defineProperties(gallery, {
    clientHeight: { configurable: true, value: 500 },
    scrollHeight: { configurable: true, value: 1080 },
    scrollTop: { configurable: true, value: 580 },
  });
  fireEvent.scroll(gallery);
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

  it("renders only the initial batch of a long list", () => {
    render(fixture({ [owner]: nftsFrom(30) }));

    expect(screen.getAllByTestId("nft-card")).toHaveLength(16);
    expect(screen.getByText("nft30")).toBeInTheDocument();
    expect(screen.getByText("nft15")).toBeInTheDocument();
    expect(screen.queryByText("nft14")).not.toBeInTheDocument();
  });

  it("reveals more NFTs when scrolling to the bottom", () => {
    render(fixture({ [owner]: nftsFrom(30) }));

    scrollNearBottom();
    expect(screen.getAllByTestId("nft-card")).toHaveLength(24);
    expect(screen.getByText("nft14")).toBeInTheDocument();
    expect(screen.queryByText("nft6")).not.toBeInTheDocument();

    scrollNearBottom();
    expect(screen.getAllByTestId("nft-card")).toHaveLength(30);
    expect(screen.getByText("nft1")).toBeInTheDocument();
  });

  it("caps the revealed batch at the end of the list", () => {
    render(fixture({ [owner]: nftsFrom(20) }));

    scrollNearBottom();

    expect(screen.getAllByTestId("nft-card")).toHaveLength(20);
  });

  it("doesn't render pagination controls", () => {
    render(fixture({ [owner]: nftsFrom(30) }));

    expect(screen.queryByTestId("nfts-prev-page")).not.toBeInTheDocument();
    expect(screen.queryByTestId("nfts-next-page")).not.toBeInTheDocument();
    expect(screen.queryByTestId("nfts-page-indicator")).not.toBeInTheDocument();
  });

  it("returns to the initial batch when the selected accounts change", () => {
    const nfts = nftsFrom(30);
    const { rerender } = render(fixture({ [owner]: nfts }));

    scrollNearBottom();
    expect(screen.getAllByTestId("nft-card")).toHaveLength(24);

    rerender(fixture({ [mockImplicitAddress(2).pkh]: nfts }));

    expect(screen.getAllByTestId("nft-card")).toHaveLength(16);
    expect(screen.getByText("nft30")).toBeInTheDocument();
    expect(screen.queryByText("nft14")).not.toBeInTheDocument();
  });
});
