import { type NFTBalance, mockNFTBalance } from "@amami/core";
import { mockImplicitAddress } from "@amami/tezos";

import { NFTDrawerCard } from "./NFTDrawerCard";
import { render, screen, userEvent } from "../../mocks/testUtils";

const fixture = (nft: NFTBalance, ownerPkh = mockImplicitAddress(0).pkh) => {
  const NFTBalanceWithOwner = { ...nft, owner: ownerPkh };
  return <NFTDrawerCard nft={NFTBalanceWithOwner} />;
};

describe("NFTDrawerCard", () => {
  it("renders the image", () => {
    const nft = mockNFTBalance(0);
    render(fixture(nft));

    expect(screen.getByTestId("nft-image")).toHaveAttribute(
      "src",
      "https://ipfs.fileship.xyz/zdj7Wk92xWxpzGqT6sE4cx7umUyWaX2Ck8MrSEmPAR31sNWG0"
    );
  });

  describe("name", () => {
    it("doesn't render if name is absent", () => {
      const nft = mockNFTBalance(0);
      delete nft.metadata.name;
      render(fixture(nft));

      expect(screen.queryByTestId("nft-name")).not.toBeInTheDocument();
    });

    it("renders a name when it's present", () => {
      const nft = mockNFTBalance(0);
      render(fixture(nft));

      expect(screen.getByTestId("nft-name")).toHaveTextContent("Tezzardz #0");
    });
  });

  describe("description", () => {
    it("doesn't render if name is absent", () => {
      const nft = mockNFTBalance(0);
      delete nft.metadata.name;
      render(fixture(nft));

      expect(screen.queryByTestId("nft-description")).not.toBeInTheDocument();
    });

    it("renders a name when it's present", () => {
      const nft = mockNFTBalance(0);
      nft.metadata.description = "Some description";
      render(fixture(nft));

      expect(screen.getByTestId("nft-description")).toHaveTextContent("Some description");
    });
  });

  describe("owned counter", () => {
    it("doesn't render if I own only one nft", () => {
      const nft = mockNFTBalance(0);
      nft.balance = "1";
      render(fixture(nft));

      expect(screen.queryByTestId("nft-owned-count")).not.toBeInTheDocument();
    });

    it("renders the number of owned NFT instances", () => {
      const nft = mockNFTBalance(0);
      nft.balance = "123";
      render(fixture(nft));

      const badge = screen.getByTestId("nft-owned-count");
      expect(badge).toHaveTextContent("x123");
      expect(badge.parentElement).toHaveClass("relative");
      expect(screen.getByTestId("nft-image").parentElement).toBe(badge.parentElement);
    });
  });

  describe("accordions", () => {
    it("opens Properties without opening JSON", async () => {
      const user = userEvent.setup();
      render(fixture(mockNFTBalance(0)));

      const propertiesTrigger = screen.getByRole("button", { name: "Properties" });
      const jsonTrigger = screen.getByRole("button", { name: "JSON" });

      await user.click(propertiesTrigger);

      expect(propertiesTrigger).toHaveAttribute("aria-expanded", "true");
      expect(jsonTrigger).toHaveAttribute("aria-expanded", "false");
    });
  });
});
