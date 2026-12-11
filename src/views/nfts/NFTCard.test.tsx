import { mockNFTBalance } from "@amami/core";
import { mockImplicitAddress } from "@amami/tezos";

import { NFTCard } from "./NFTCard";
import { act, fireEvent, render, screen, userEvent } from "../../mocks/testUtils";

describe("NFTCard", () => {
  const nft = { ...mockNFTBalance(0), owner: mockImplicitAddress(0).pkh };

  it("displays the nft image correctly", () => {
    render(<NFTCard nft={nft} />);

    const image = screen.getByTestId("nft-image");
    expect(image).toHaveAttribute(
      "src",
      "https://ipfs.fileship.xyz/zdj7Wk92xWxpzGqT6sE4cx7umUyWaX2Ck8MrSEmPAR31sNWG0"
    );
    expect(image).toHaveClass("aspect-square", "object-cover");
    expect(screen.getByTestId("nft-preview")).toHaveClass("rounded-sm");
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("upgrades from the thumbnail image to the display image", () => {
    const thumbnailNft = {
      ...nft,
      displayUri: "ipfs://displayCid",
      metadata: {
        ...nft.metadata,
        displayUri: "ipfs://displayCid",
        thumbnailUri: "ipfs://thumbnailCid",
      },
    };

    render(<NFTCard nft={thumbnailNft} />);

    expect(screen.getByTestId("nft-image")).toHaveAttribute(
      "src",
      "https://ipfs.fileship.xyz/thumbnailCid"
    );

    fireEvent.load(screen.getByTestId("nft-preview-upgrade"));

    expect(screen.getByTestId("nft-image")).toHaveAttribute(
      "src",
      "https://ipfs.fileship.xyz/displayCid"
    );
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("reveals the NFT name with a hover overlay and no card frame", () => {
    render(<NFTCard nft={nft} />);

    expect(screen.getByTestId("nft-card-name")).toHaveClass(
      "translate-y-full",
      "group-hover:translate-y-0"
    );
    const card = screen.getByTestId("nft-card");
    expect(card).not.toHaveClass("border");
    expect(card).not.toHaveClass("bg-gray-900");
  });

  describe("owned counter", () => {
    it("doesn't render if I own only one nft", () => {
      render(<NFTCard nft={nft} />);

      expect(screen.queryByTestId("nft-owned-count")).not.toBeInTheDocument();
    });

    it("renders the owned count anchored to the card", () => {
      render(<NFTCard nft={{ ...nft, balance: "123" }} />);

      const badge = screen.getByTestId("nft-owned-count");
      expect(badge).toHaveTextContent("x123");
      expect(badge.parentElement).toHaveClass("relative");
      expect(screen.getByTestId("nft-image").parentElement).toBe(badge.parentElement);
    });
  });

  describe("highlighting", () => {
    it("doesn't highlight the NFT if it's not selected", () => {
      render(<NFTCard nft={nft} />);

      expect(screen.queryByTestId("nft-card-selected")).not.toBeInTheDocument();
      expect(screen.getByTestId("nft-card")).toBeInTheDocument();
    });

    it("highlights the NFT if it's selected", () => {
      render(<NFTCard isSelected nft={nft} />);

      expect(screen.getByTestId("nft-card-selected")).toBeInTheDocument();
      expect(screen.queryByTestId("nft-card")).not.toBeInTheDocument();
    });

    it("calls onSelect on click", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();

      render(<NFTCard nft={nft} onSelect={onSelect} />);

      await act(() => user.click(screen.getByTestId("nft-card")));

      expect(onSelect).toHaveBeenCalledWith(nft);
    });
  });
});
