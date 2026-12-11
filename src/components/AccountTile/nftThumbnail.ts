import { type NFT } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

// Generic placeholder used by hic et nunc, it never contains the actual artwork.
const DEFAULT_HEN_THUMBNAIL_CID = "QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc";

// Only bare IPFS CIDs are accepted. Rejecting paths, schemes and hosts keeps the
// browser pointed exclusively at the trusted IPFS gateway.
const IPFS_THUMBNAIL_URI = /^ipfs:\/\/([a-zA-Z0-9]+)$/;

/**
 * Returns the trusted thumbnail URL for an NFT, or `null` when the NFT
 * doesn't expose a safe thumbnail.
 *
 * Only `metadata.thumbnailUri` is considered: no `displayUri`/`artifactUri`
 * fallbacks, no `data:` URIs (on-chain art) and no arbitrary external hosts.
 * The CID is resolved through the same IPFS gateway as every other NFT image,
 * so thumbnails share its cache.
 */
export const getNFTThumbnailUrl = (nft: NFT): string | null => {
  const cid = IPFS_THUMBNAIL_URI.exec(nft.metadata.thumbnailUri ?? "")?.[1];

  if (!cid || cid === DEFAULT_HEN_THUMBNAIL_CID) {
    return null;
  }

  return getIPFSurl(`ipfs://${cid}`) ?? null;
};
