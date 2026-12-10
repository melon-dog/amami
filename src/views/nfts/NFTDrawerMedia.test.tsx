import { type NFTBalance, mockNFTBalance } from "@amami/core";
import { getIPFSurl, mockImplicitAddress } from "@amami/tezos";

import { NFTDrawerMedia } from "./NFTDrawerMedia";
import { fireEvent, render, screen } from "../../mocks/testUtils";

const THUMBNAIL_URI = "ipfs://thumbnail";
const ARTIFACT_URI = "ipfs://artifact";
const THUMBNAIL_URL = getIPFSurl(THUMBNAIL_URI);
const ARTIFACT_URL = getIPFSurl(ARTIFACT_URI);
const DISPLAY_URL = getIPFSurl(mockNFTBalance(0).displayUri);

const fixture = (nft: NFTBalance) => (
  <NFTDrawerMedia nft={{ ...nft, owner: mockImplicitAddress(0).pkh }} />
);

const mockNFTWithMedia = (mimeType = "image/png") => {
  const nft = mockNFTBalance(0);
  nft.metadata.thumbnailUri = THUMBNAIL_URI;
  nft.metadata.artifactUri = ARTIFACT_URI;
  nft.metadata.formats = [{ mimeType, uri: ARTIFACT_URI }];
  return nft;
};

describe("NFTDrawerMedia", () => {
  it("shows the thumbnail first and swaps it for the artifact when it loads", () => {
    render(fixture(mockNFTWithMedia()));

    const thumbnail = screen.getByTestId("nft-image");
    const large = screen.getByTestId("nft-large-image");

    expect(thumbnail.parentElement).toHaveClass("rounded-sm");
    expect(thumbnail).toHaveAttribute("src", THUMBNAIL_URL);
    expect(thumbnail).toHaveClass("opacity-100");
    expect(large).toHaveAttribute("src", ARTIFACT_URL);
    expect(large).toHaveClass("opacity-0");

    fireEvent.load(large);

    expect(large).toHaveClass("opacity-100");
    expect(thumbnail).toHaveClass("opacity-0");
  });

  it("falls back to displayUri when the artifact fails", () => {
    render(fixture(mockNFTWithMedia()));

    fireEvent.error(screen.getByTestId("nft-large-image"));

    const display = screen.getByTestId("nft-large-image");
    expect(display).toHaveAttribute("src", DISPLAY_URL);
    expect(display).toHaveClass("opacity-0");

    fireEvent.load(display);

    expect(display).toHaveClass("opacity-100");
  });

  it("keeps the thumbnail when no large media can be loaded", () => {
    render(fixture(mockNFTWithMedia()));

    fireEvent.error(screen.getByTestId("nft-large-image"));
    fireEvent.error(screen.getByTestId("nft-large-image"));

    expect(screen.queryByTestId("nft-large-image")).not.toBeInTheDocument();
    expect(screen.getByTestId("nft-image")).toHaveClass("opacity-100");
  });

  it("plays video artifacts after the thumbnail and falls back to displayUri if they fail", () => {
    render(fixture(mockNFTWithMedia("video/mp4")));

    const thumbnail = screen.getByTestId("nft-image");
    const video = screen.getByTestId("nft-large-video");
    expect(screen.queryByTestId("nft-large-image")).not.toBeInTheDocument();
    expect(video).toHaveAttribute("src", ARTIFACT_URL);
    expect(video).toHaveClass("opacity-0");

    fireEvent.canPlay(video);

    expect(video).toHaveClass("opacity-100");
    expect(thumbnail).toHaveClass("opacity-0");

    fireEvent.error(video);

    const display = screen.getByTestId("nft-large-image");
    expect(display).toHaveAttribute("src", DISPLAY_URL);
    expect(thumbnail).toHaveClass("opacity-100");
  });

  it("doesn't try to display html artifacts as images", () => {
    render(fixture(mockNFTWithMedia("text/html")));

    expect(screen.getByTestId("nft-large-image")).toHaveAttribute("src", DISPLAY_URL);
  });
});
