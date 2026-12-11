import { fullId, mockImplicitAccount, mockNFTBalance } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

import { AccountTileNFT } from "./AccountTileNFT";
import { fireEvent, render, screen } from "../../mocks/testUtils";

const THUMBNAIL_CID = "QmYmJEVEeMF32gGWhcYhZtQv6oYkFherg55DttuVh2y379";
const DIPDUP_THUMBNAIL_URL = `https://thumbs.dipdup.net/${THUMBNAIL_CID}`;
const IPFS_THUMBNAIL_URL = getIPFSurl(`ipfs://${THUMBNAIL_CID}`);
const owner = mockImplicitAccount(0).address.pkh;

const mockNFTWithThumbnail = () => {
  const nft = mockNFTBalance(0);
  nft.metadata.thumbnailUri = `ipfs://${THUMBNAIL_CID}`;

  return nft;
};

describe("<AccountTileNFT />", () => {
  it("renders the trusted DipDup thumbnail", () => {
    const nft = mockNFTWithThumbnail();

    render(<AccountTileNFT nft={nft} onUnavailable={vi.fn()} owner={owner} />);

    const image = screen.getByRole("img");
    expect(image).toHaveAttribute("src", DIPDUP_THUMBNAIL_URL);
    expect(image).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(screen.getByTestId("nft-link")).toHaveAttribute(
      "href",
      `#/home/${owner}/${fullId(nft)}`
    );
    expect(screen.getByTestId("nft-link")).toHaveClass("group");
    expect(screen.getByTestId("nft-hover-border")).toHaveClass("group-hover:opacity-100");
  });

  it("shows a skeleton while the thumbnail loads", () => {
    render(<AccountTileNFT nft={mockNFTWithThumbnail()} onUnavailable={vi.fn()} owner={owner} />);

    const image = screen.getByRole("img");
    expect(screen.getByTestId("nft-skeleton")).toBeInTheDocument();
    expect(image).toHaveClass("opacity-0");

    fireEvent.load(image);

    expect(screen.queryByTestId("nft-skeleton")).not.toBeInTheDocument();
    expect(image).toHaveClass("opacity-100");
  });

  it("falls back to IPFS when the DipDup thumbnail fails", () => {
    const onUnavailable = vi.fn();
    render(
      <AccountTileNFT nft={mockNFTWithThumbnail()} onUnavailable={onUnavailable} owner={owner} />
    );

    const image = screen.getByRole("img");
    fireEvent.error(image);

    expect(onUnavailable).not.toHaveBeenCalled();
    expect(image).toHaveAttribute("src", IPFS_THUMBNAIL_URL);
    expect(screen.getByTestId("nft-skeleton")).toBeInTheDocument();
    expect(image).toHaveClass("opacity-0");

    fireEvent.load(image);

    expect(screen.queryByTestId("nft-skeleton")).not.toBeInTheDocument();
    expect(image).toHaveClass("opacity-100");
  });

  it("removes the NFT when both thumbnails fail", () => {
    const onUnavailable = vi.fn();
    render(
      <AccountTileNFT nft={mockNFTWithThumbnail()} onUnavailable={onUnavailable} owner={owner} />
    );

    const image = screen.getByRole("img");
    fireEvent.error(image);
    fireEvent.error(image);

    expect(onUnavailable).toHaveBeenCalledOnce();
  });

  it("renders a still image even for video NFTs", () => {
    const nft = mockNFTWithThumbnail();
    nft.metadata.artifactUri = "ipfs://QmVideo";
    nft.metadata.formats = [{ mimeType: "video/mp4", uri: nft.metadata.artifactUri }];

    render(<AccountTileNFT nft={nft} onUnavailable={vi.fn()} owner={owner} />);

    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(document.querySelector("video")).not.toBeInTheDocument();
  });

  it("doesn't render NFTs without a safe thumbnail", () => {
    const nft = mockNFTBalance(0);
    nft.metadata.thumbnailUri = "data:image/png;base64,AAAA";

    render(<AccountTileNFT nft={nft} onUnavailable={vi.fn()} owner={owner} />);

    expect(screen.queryByTestId("nft-link")).not.toBeInTheDocument();
  });
});
