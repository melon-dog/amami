import { mockNFTBalance } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

import { getNFTThumbnailUrls } from "./nftThumbnail";

const THUMBNAIL_CID = "QmYmJEVEeMF32gGWhcYhZtQv6oYkFherg55DttuVh2y379";

const thumbnailUrlsFor = (thumbnailUri?: string) => {
  const nft = mockNFTBalance(0);
  nft.metadata.thumbnailUri = thumbnailUri;

  return getNFTThumbnailUrls(nft);
};

describe("getNFTThumbnailUrls", () => {
  it("builds the trusted DipDup and IPFS URLs", () => {
    expect(thumbnailUrlsFor(`ipfs://${THUMBNAIL_CID}`)).toEqual({
      dipdup: `https://thumbs.dipdup.net/${THUMBNAIL_CID}`,
      ipfs: getIPFSurl(`ipfs://${THUMBNAIL_CID}`),
    });
  });

  it.each([
    ["a missing thumbnail", undefined],
    ["an on-chain data URI", "data:image/png;base64,AAAA"],
    ["an external URL", "https://example.com/thumbnail.png"],
    ["an IPFS path", `ipfs://${THUMBNAIL_CID}/thumbnail.png`],
    ["the default HEN thumbnail", "ipfs://QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc"],
  ])("returns null for %s", (_, thumbnailUri) => {
    expect(thumbnailUrlsFor(thumbnailUri)).toBeNull();
  });
});
