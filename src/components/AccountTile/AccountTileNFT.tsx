import { AspectRatio, Image, Skeleton } from "@amami/components";
import { type NFT, fullId } from "@amami/core";
import { type RawPkh } from "@amami/tezos";

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { getNFTThumbnailUrls } from "./nftThumbnail";

/**
 * Small NFT thumbnail displayed in the account tile.
 *
 * Thumbnails are loaded from DipDup first, then from the IPFS gateway as a
 * fallback. If both fail, `onUnavailable` lets the parent remove the NFT from
 * the preview list. Only still images are supported.
 */
export const AccountTileNFT = ({
  nft,
  owner,
  onUnavailable,
}: {
  nft: NFT;
  owner: RawPkh;
  onUnavailable: () => void;
}) => {
  const urls = getNFTThumbnailUrls(nft);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isUsingFallback, setIsUsingFallback] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  const src = urls ? (isUsingFallback ? urls.ipfs : urls.dipdup) : null;

  // Cached images can already be complete before React attaches the onLoad handler.
  useEffect(() => {
    if (imageRef.current?.complete && imageRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [src]);

  if (!src) {
    return null;
  }

  const onImageError = () => {
    if (!isUsingFallback) {
      setIsLoaded(false);
      setIsUsingFallback(true);
      return;
    }

    onUnavailable();
  };

  return (
    <Link
      className="group inline-block rounded-sm"
      data-testid="nft-link"
      onClick={event => event.stopPropagation()}
      to={`/home/${owner}/${fullId(nft)}`}
    >
      <AspectRatio className="block-8 inline-8" ratio={1}>
        <Image
          alt={nft.metadata.name ?? ""}
          className={`
            rounded-sm object-cover transition-opacity block-full inline-full
            ${isLoaded ? "opacity-100" : "opacity-0"}
          `}
          onError={onImageError}
          onLoad={() => setIsLoaded(true)}
          ref={imageRef}
          referrerPolicy="no-referrer"
          src={src}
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
