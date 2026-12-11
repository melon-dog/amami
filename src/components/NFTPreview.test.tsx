import { type NFTBalance, mockNFTBalance } from "@amami/core";

import { NFTPreview } from "./NFTPreview";
import { fireEvent, render, screen } from "../mocks/testUtils";

const THUMBNAIL_URI = "ipfs://thumbCid";
const DISPLAY_URI = "ipfs://displayCid";
const ARTIFACT_URI = "ipfs://artifactCid";

const url = (uri: string) => `https://ipfs.fileship.xyz/${uri.replace("ipfs://", "")}`;

const fixtureNft = (artifactMime?: string): NFTBalance => {
  const base = mockNFTBalance(0);

  return {
    ...base,
    displayUri: DISPLAY_URI,
    metadata: {
      ...base.metadata,
      displayUri: DISPLAY_URI,
      thumbnailUri: THUMBNAIL_URI,
      artifactUri: ARTIFACT_URI,
      ...(artifactMime
        ? { formats: [{ mimeType: artifactMime, uri: ARTIFACT_URI }] }
        : {}),
    },
  };
};

const fixture = (nft: NFTBalance, maxSource?: "thumbnail" | "display" | "artifact") => (
  <NFTPreview maxSource={maxSource} nft={nft} />
);

const upgrade = () => screen.getByTestId("nft-preview-upgrade");

describe("NFTPreview", () => {
  it("starts at the thumbnail and upgrades to the display image when it loads", () => {
    render(fixture(fixtureNft()));

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(THUMBNAIL_URI));
    expect(upgrade()).toHaveAttribute("src", url(DISPLAY_URI));

    fireEvent.load(upgrade());

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(DISPLAY_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("upgrades to the artifact last when it is the selected ceiling", () => {
    render(fixture(fixtureNft(), "artifact"));

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(THUMBNAIL_URI));

    fireEvent.load(upgrade());
    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(DISPLAY_URI));
    expect(upgrade()).toHaveAttribute("src", url(ARTIFACT_URI));

    fireEvent.load(upgrade());
    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(ARTIFACT_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("stays on the thumbnail when it is the selected ceiling", () => {
    render(fixture(fixtureNft(), "thumbnail"));

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(THUMBNAIL_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("skips a failing display image and upgrades straight to the artifact", () => {
    render(fixture(fixtureNft(), "artifact"));

    fireEvent.error(upgrade());

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(THUMBNAIL_URI));
    expect(upgrade()).toHaveAttribute("src", url(ARTIFACT_URI));

    fireEvent.load(upgrade());

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(ARTIFACT_URI));
  });

  it("caps the ladder at the display image when the artifact is a video", () => {
    render(fixture(fixtureNft("video/mp4"), "artifact"));

    fireEvent.load(upgrade());

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(DISPLAY_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("doesn't upgrade when the thumbnail and the display image are the same", () => {
    const base = mockNFTBalance(0);
    const nft: NFTBalance = {
      ...base,
      displayUri: DISPLAY_URI,
      metadata: { ...base.metadata, displayUri: DISPLAY_URI },
    };

    render(fixture(nft, "display"));

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(DISPLAY_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });
});
