import { type NFTBalance, fullId } from "@amami/core";
import { AspectRatio, Skeleton } from "@amami/components";
import { type RawPkh } from "@amami/tezos";

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { NFTPreview } from "../NFTPreview";
import { getNFTThumbnailUrl } from "./nftThumbnail";

/**
 * Small NFT thumbnail displayed in the account tile.
 *
 * Reuses the shared NFT preview capped at the thumbnail source and without the
 * name caption or the owned-count badge. NFTs without a safe thumbnail aren't
 * rendered at all, and `onUnavailable` lets the parent drop an NFT whose image
 * fails to load.
 */
export const AccountTileNFT = ({
  nft,
  owner,
  onUnavailable,
}: {
  nft: NFTBalance;
  owner: RawPkh;
  onUnavailable: () => void;
}) => {
  const thumbnailUrl = getNFTThumbnailUrl(nft);
  const [isLoaded, setIsLoaded] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  // Cached images can already be complete before React attaches the onLoad handler.
  useEffect(() => {
    if (imageRef.current?.complete && imageRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [thumbnailUrl]);

  if (!thumbnailUrl) {
    return null;
  }

  return (
    <Link
      className="group inline-block rounded-sm"
      data-testid="nft-link"
      onClick={event => event.stopPropagation()}
      to={`/home/${owner}/${fullId(nft)}`}
    >
      <AspectRatio className="block-8 inline-8" ratio={1}>
        <NFTPreview
          badge={false}
          caption={false}
          className="rounded-sm block-full inline-full"
          imageClassName="rounded-sm object-cover block-full inline-full"
          imageRef={imageRef}
          maxSource="thumbnail"
          nft={nft}
          onImageError={onUnavailable}
          onImageLoad={() => setIsLoaded(true)}
        />
        {!isLoaded && (
          <Skeleton className="absolute inset-0 z-1 rounded-sm" data-testid="nft-skeleton" />
        )}
        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0 z-2 rounded-sm border
            border-green/60 opacity-0
            group-hover:opacity-100
            motion-safe:transition-opacity motion-safe:duration-150
          "
          data-testid="nft-hover-border"
        />
      </AspectRatio>
    </Link>
  );
};
