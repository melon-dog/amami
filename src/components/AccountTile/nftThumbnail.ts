import { type NFT } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

const DIPDUP_THUMBS_BASE_URL = "https://thumbs.dipdup.net/";

// Generic placeholder used by hic et nunc, it never contains the actual artwork.
const DEFAULT_HEN_THUMBNAIL_CID = "QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc";

// Only bare IPFS CIDs are accepted. Rejecting paths, schemes and hosts keeps the
// browser pointed exclusively at the trusted DipDup and IPFS gateways.
const IPFS_THUMBNAIL_URI = /^ipfs:\/\/([a-zA-Z0-9]+)$/;

export type NFTThumbnailUrls = {
  dipdup: string;
  ipfs: string;
};

/**
 * Returns the trusted thumbnail URLs for an NFT, or `null` when the NFT
 * doesn't expose a safe thumbnail.
 *
 * Only `metadata.thumbnailUri` is considered: no `displayUri`/`artifactUri`
 * fallbacks, no `data:` URIs (on-chain art) and no arbitrary external hosts.
 * Both URLs are built from the same validated CID, so the IPFS fallback can
 * never point to an unvetted location.
 */
export const getNFTThumbnailUrls = (nft: NFT): NFTThumbnailUrls | null => {
  const cid = IPFS_THUMBNAIL_URI.exec(nft.metadata.thumbnailUri ?? "")?.[1];

  if (!cid || cid === DEFAULT_HEN_THUMBNAIL_CID) {
    return null;
  }

  const ipfs = getIPFSurl(`ipfs://${cid}`);

  if (!ipfs) {
    return null;
  }

  return {
    dipdup: `${DIPDUP_THUMBS_BASE_URL}${cid}`,
    ipfs,
  };
};
