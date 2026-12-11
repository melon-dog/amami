import { type NFTBalance, mockNFTBalance } from "@amami/core";

import { NFTPreview, type NFTPreviewSource } from "./NFTPreview";
import { fireEvent, render, screen } from "../mocks/testUtils";

const THUMBNAIL_URI = "ipfs://thumbCid";
const DISPLAY_URI = "ipfs://displayCid";
const ARTIFACT_URI = "ipfs://artifactCid";
const PLACEHOLDER_URI = "ipfs://QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc";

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

const placeholderThumbNft = (artifactMime?: string): NFTBalance => {
  const nft = fixtureNft(artifactMime);

  return {
    ...nft,
    displayUri: PLACEHOLDER_URI,
    metadata: {
      ...nft.metadata,
      displayUri: PLACEHOLDER_URI,
      thumbnailUri: PLACEHOLDER_URI,
    },
  };
};

const fixture = (
  nft: NFTBalance,
  maxSource?: NFTPreviewSource,
  artifactUrl?: string | null
) => <NFTPreview artifactUrl={artifactUrl} maxSource={maxSource} nft={nft} />;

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

  it("targets the artifact directly when the lighter stages are placeholders", () => {
    render(fixture(placeholderThumbNft(), "thumbnail"));

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(ARTIFACT_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("skips a placeholder artifact and stays on the display image", () => {
    const nft = fixtureNft();
    nft.metadata.artifactUri = PLACEHOLDER_URI;

    render(fixture(nft, "artifact"));

    fireEvent.load(upgrade());

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(DISPLAY_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("falls back to the placeholder thumbnail when every other stage is unusable", () => {
    const nft = placeholderThumbNft();
    nft.metadata.artifactUri = PLACEHOLDER_URI;

    render(fixture(nft, "thumbnail", null));

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(PLACEHOLDER_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("uses the provided artifact URL as the last stage", () => {
    render(fixture(fixtureNft("video/mp4"), "artifact", url(ARTIFACT_URI)));

    fireEvent.load(upgrade());
    fireEvent.load(upgrade());

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(ARTIFACT_URI));
    expect(screen.queryByTestId("nft-preview-upgrade")).not.toBeInTheDocument();
  });

  it("disables the artifact stage when the override is null", () => {
    render(fixture(fixtureNft(), "artifact", null));

    fireEvent.load(upgrade());

    expect(screen.getByTestId("nft-image")).toHaveAttribute("src", url(DISPLAY_URI));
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
