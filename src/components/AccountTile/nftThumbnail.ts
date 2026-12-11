import { type NFT, isPlaceholderNftUri, mimeType } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

// Only bare IPFS CIDs are accepted. Rejecting paths, schemes and hosts keeps the
// browser pointed exclusively at the trusted IPFS gateway.
const IPFS_CID_URI = /^ipfs:\/\/([a-zA-Z0-9]+)$/;

const safeGatewayUrl = (uri: string | undefined): string | null => {
  const cid = IPFS_CID_URI.exec(uri ?? "")?.[1];

  if (!cid || isPlaceholderNftUri(uri)) {
    return null;
  }

  return getIPFSurl(`ipfs://${cid}`) ?? null;
};

/**
 * Returns the trusted thumbnail URL for an NFT, or `null` when the NFT
 * doesn't expose a safe thumbnail.
 *
 * Only `metadata.thumbnailUri` is considered: no `displayUri`/`artifactUri`
 * fallbacks, no `data:` URIs (on-chain art), no arbitrary external hosts and
 * no placeholder CIDs. The CID is resolved through the same IPFS
 * gateway as every other NFT image, so thumbnails share its cache.
 */
export const getNFTThumbnailUrl = (nft: NFT): string | null =>
  safeGatewayUrl(nft.metadata.thumbnailUri);

/**
 * Returns the trusted artifact URL for an NFT, or `null` when the artifact
 * isn't a still image hosted on the gateway. Placeholder thumbnails
 * make the preview fall back to this stage.
 */
export const getNFTArtifactUrl = (nft: NFT): string | null => {
  if ((mimeType(nft) ?? "").toLowerCase().startsWith("video/")) {
    return null;
  }

  return safeGatewayUrl(nft.metadata.artifactUri);
};

/**
 * Whether the account tile can render any image for the NFT through its
 * allow-listed gateway URLs.
 */
export const hasNFTPreviewMedia = (nft: NFT): boolean =>
  getNFTThumbnailUrl(nft) !== null || getNFTArtifactUrl(nft) !== null;
