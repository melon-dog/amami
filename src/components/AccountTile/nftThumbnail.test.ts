import { mockNFTBalance } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

import { getNFTThumbnailUrl } from "./nftThumbnail";

const THUMBNAIL_CID = "QmYmJEVEeMF32gGWhcYhZtQv6oYkFherg55DttuVh2y379";

const thumbnailUrlFor = (thumbnailUri?: string) => {
  const nft = mockNFTBalance(0);
  nft.metadata.thumbnailUri = thumbnailUri;

  return getNFTThumbnailUrl(nft);
};

describe("getNFTThumbnailUrl", () => {
  it("builds the trusted IPFS gateway URL", () => {
    expect(thumbnailUrlFor(`ipfs://${THUMBNAIL_CID}`)).toEqual(
      getIPFSurl(`ipfs://${THUMBNAIL_CID}`)
    );
  });

  it.each([
    ["a missing thumbnail", undefined],
    ["an on-chain data URI", "data:image/png;base64,AAAA"],
    ["an external URL", "https://example.com/thumbnail.png"],
    ["an IPFS path", `ipfs://${THUMBNAIL_CID}/thumbnail.png`],
    ["the default HEN thumbnail", "ipfs://QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc"],
  ])("returns null for %s", (_, thumbnailUri) => {
    expect(thumbnailUrlFor(thumbnailUri)).toBeNull();
  });
});
