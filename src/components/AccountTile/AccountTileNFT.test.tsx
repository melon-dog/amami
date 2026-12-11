import { fullId, mockImplicitAccount, mockNFTBalance } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

import { AccountTileNFT } from "./AccountTileNFT";
import { fireEvent, render, screen } from "../../mocks/testUtils";

const THUMBNAIL_CID = "QmYmJEVEeMF32gGWhcYhZtQv6oYkFherg55DttuVh2y379";
const PLACEHOLDER_CID = "QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc";
const THUMBNAIL_URL = getIPFSurl(`ipfs://${THUMBNAIL_CID}`);
const owner = mockImplicitAccount(0).address.pkh;

const mockNFTWithThumbnail = () => {
  const nft = mockNFTBalance(0);
  nft.metadata.thumbnailUri = `ipfs://${THUMBNAIL_CID}`;

  return nft;
};

describe("<AccountTileNFT />", () => {
  it("renders the thumbnail through the shared preview without a caption", () => {
    const nft = mockNFTWithThumbnail();

    render(<AccountTileNFT nft={nft} onUnavailable={vi.fn()} owner={owner} />);

    const image = screen.getByRole("img");
    expect(image).toHaveAttribute("src", THUMBNAIL_URL);
    expect(image).toHaveClass("block-full", "inline-full", "object-cover");
    expect(screen.queryByTestId("nft-card-name")).not.toBeInTheDocument();
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
    expect(screen.getByTestId("nft-link")).toHaveAttribute(
      "href",
      `#/home/${owner}/${fullId(nft)}`
    );
    expect(screen.getByTestId("nft-link")).toHaveClass("group");
    expect(screen.getByTestId("nft-hover-border")).toHaveClass("group-hover:opacity-100");
  });

  it("doesn't show the owned-count badge on multi-edition NFTs", () => {
    const nft = { ...mockNFTWithThumbnail(), balance: "3" };

    render(<AccountTileNFT nft={nft} onUnavailable={vi.fn()} owner={owner} />);

    expect(screen.queryByTestId("nft-owned-count")).not.toBeInTheDocument();
  });

  it("targets the artifact image when the thumbnail is the placeholder", () => {
    const ARTIFACT_CID = "QmYmJEVEeMF32gGWhcYhZtQv6oYkFherg55DttuVh2y381";
    const nft = mockNFTWithThumbnail();
    nft.displayUri = `ipfs://${PLACEHOLDER_CID}`;
    nft.metadata.displayUri = `ipfs://${PLACEHOLDER_CID}`;
    nft.metadata.thumbnailUri = `ipfs://${PLACEHOLDER_CID}`;
    nft.metadata.artifactUri = `ipfs://${ARTIFACT_CID}`;
    nft.metadata.formats = [{ mimeType: "image/png", uri: nft.metadata.artifactUri }];

    render(<AccountTileNFT nft={nft} onUnavailable={vi.fn()} owner={owner} />);

    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      `https://ipfs.fileship.xyz/${ARTIFACT_CID}`
    );
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("shows a skeleton while the thumbnail loads", () => {
    render(<AccountTileNFT nft={mockNFTWithThumbnail()} onUnavailable={vi.fn()} owner={owner} />);

    expect(screen.getByTestId("nft-skeleton")).toBeInTheDocument();

    fireEvent.load(screen.getByRole("img"));

    expect(screen.queryByTestId("nft-skeleton")).not.toBeInTheDocument();
  });

  it("removes the NFT when the thumbnail fails to load", () => {
    const onUnavailable = vi.fn();
    render(
      <AccountTileNFT nft={mockNFTWithThumbnail()} onUnavailable={onUnavailable} owner={owner} />
    );

    fireEvent.error(screen.getByRole("img"));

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
