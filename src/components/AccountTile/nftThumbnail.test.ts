import { mockNFTBalance } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

import { getNFTArtifactUrl, getNFTThumbnailUrl, hasNFTPreviewMedia } from "./nftThumbnail";

const THUMBNAIL_CID = "QmYmJEVEeMF32gGWhcYhZtQv6oYkFherg55DttuVh2y379";
const ARTIFACT_CID = "QmYmJEVEeMF32gGWhcYhZtQv6oYkFherg55DttuVh2y381";
const PLACEHOLDER_CID = "QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc";

const nftWith = (thumbnailUri?: string, artifactUri?: string) => {
  const nft = mockNFTBalance(0);
  nft.metadata.thumbnailUri = thumbnailUri;
  nft.metadata.artifactUri = artifactUri;

  return nft;
};

describe("getNFTThumbnailUrl", () => {
  it("builds the trusted IPFS gateway URL", () => {
    expect(getNFTThumbnailUrl(nftWith(`ipfs://${THUMBNAIL_CID}`))).toEqual(
      getIPFSurl(`ipfs://${THUMBNAIL_CID}`)
    );
  });

  it.each([
    ["a missing thumbnail", undefined],
    ["an on-chain data URI", "data:image/png;base64,AAAA"],
    ["an external URL", "https://example.com/thumbnail.png"],
    ["an IPFS path", `ipfs://${THUMBNAIL_CID}/thumbnail.png`],
    ["a placeholder thumbnail", `ipfs://${PLACEHOLDER_CID}`],
  ])("returns null for %s", (_, thumbnailUri) => {
    expect(getNFTThumbnailUrl(nftWith(thumbnailUri))).toBeNull();
  });
});

describe("getNFTArtifactUrl", () => {
  it("builds the trusted IPFS gateway URL", () => {
    const nft = nftWith(undefined, `ipfs://${ARTIFACT_CID}`);

    expect(getNFTArtifactUrl(nft)).toEqual(getIPFSurl(`ipfs://${ARTIFACT_CID}`));
  });

  it.each([
    ["a missing artifact", undefined],
    ["an on-chain data URI", "data:image/png;base64,AAAA"],
    ["an external URL", "https://example.com/artifact.png"],
    ["an IPFS path", `ipfs://${ARTIFACT_CID}/artifact.png`],
    ["a placeholder artifact", `ipfs://${PLACEHOLDER_CID}`],
    ["a video artifact", `ipfs://${ARTIFACT_CID}`],
  ])("returns null for %s", (_, artifactUri) => {
    const nft = nftWith(`ipfs://${THUMBNAIL_CID}`, artifactUri);
    if (artifactUri === `ipfs://${ARTIFACT_CID}`) {
      nft.metadata.formats = [{ mimeType: "video/mp4", uri: artifactUri }];
    }

    expect(getNFTArtifactUrl(nft)).toBeNull();
  });
});

describe("hasNFTPreviewMedia", () => {
  it("is true when only the artifact is safe", () => {
    expect(hasNFTPreviewMedia(nftWith("data:image/png;base64,AAAA", `ipfs://${ARTIFACT_CID}`))).toBe(
      true
    );
  });

  it("is false when no stage is safe", () => {
    expect(hasNFTPreviewMedia(nftWith(`ipfs://${PLACEHOLDER_CID}`, `ipfs://${PLACEHOLDER_CID}`))).toBe(false);
  });
});
