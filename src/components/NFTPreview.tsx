import {
  type NFTBalance,
  artifactUri,
  displayImageUri,
  mimeType,
  thumbnailUri,
} from "@amami/core";
import { getIPFSurl } from "@amami/tezos";
import { Image, cn } from "@amami/components";

import { type Ref, useMemo, useState } from "react";

import { NFTOwnedCountBadge } from "./NFTOwnedCountBadge";

export type NFTPreviewSource = "thumbnail" | "display" | "artifact";

const SOURCE_ORDER: NFTPreviewSource[] = ["thumbnail", "display", "artifact"];

/**
 * Progressive NFT preview: the thumbnail renders immediately and the image is
 * upgraded to the next available source up to `maxSource` as soon as it loads,
 * skipping sources that fail. The artifact stage is dropped when it points at
 * a video, which a card cannot play.
 */
export const NFTPreview = ({
  badge = true,
  badgeClassName,
  caption = true,
  className,
  imageClassName,
  imageRef,
  isSelected = false,
  maxSource = "display",
  nft,
  onImageError,
  onImageLoad,
}: {
  badge?: boolean;
  badgeClassName?: string;
  caption?: boolean;
  className?: string;
  imageClassName?: string;
  imageRef?: Ref<HTMLImageElement>;
  isSelected?: boolean;
  maxSource?: NFTPreviewSource;
  nft: NFTBalance;
  onImageError?: () => void;
  onImageLoad?: () => void;
}) => {
  const stages = useMemo(() => {
    const urls = [
      getIPFSurl(thumbnailUri(nft)),
      getIPFSurl(displayImageUri(nft)),
      getIPFSurl(artifactUri(nft)),
    ];
    const ceiling = SOURCE_ORDER.indexOf(maxSource);
    const artifactIsVideo = (mimeType(nft) ?? "").toLowerCase().startsWith("video/");

    const ladder: string[] = [];
    urls.slice(0, ceiling + 1).forEach((url, index) => {
      if (!url || (index === 2 && artifactIsVideo) || ladder.includes(url)) {
        return;
      }
      ladder.push(url);
    });

    return ladder;
  }, [maxSource, nft]);

  const [seenNft, setSeenNft] = useState(nft);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [skippedUrls, setSkippedUrls] = useState<string[]>([]);

  // A preview can be reused for another NFT: restart the ladder from scratch.
  if (nft !== seenNft) {
    setSeenNft(nft);
    setCurrentUrl(null);
    setSkippedUrls([]);
  }

  const visibleUrl = currentUrl ?? stages[0];
  const candidateUrl = stages
    .slice(Math.max(stages.indexOf(visibleUrl), 0) + 1)
    .find(url => !skippedUrls.includes(url));

  return (
    <div
      className={cn("relative overflow-hidden rounded-sm", className)}
      data-testid="nft-preview"
    >
      <Image
        alt={nft.metadata.name ?? ""}
        className={cn("aspect-square object-cover", imageClassName)}
        data-testid="nft-image"
        fallbackSrc={stages[stages.length - 1]}
        onError={onImageError}
        onLoad={onImageLoad}
        ref={imageRef}
        src={visibleUrl}
      />
      {candidateUrl && (
        <Image
          alt=""
          aria-hidden="true"
          className="absolute opacity-0 block-0 inline-0"
          data-testid="nft-preview-upgrade"
          fetchPriority="low"
          key={candidateUrl}
          onError={() => setSkippedUrls(urls => [...urls, candidateUrl])}
          onLoad={() => setCurrentUrl(candidateUrl)}
          src={candidateUrl}
        />
      )}
      {caption && nft.metadata.name && (
        <div
          aria-hidden="true"
          className={cn(
            `
              absolute inset-s-0 inset-e-0 inset-be-0 z-2 bg-[rgba(0,0,0,0.65)]
              px-3 py-2 text-sm/normal font-medium text-white
              motion-safe:transition-transform motion-safe:duration-200
              motion-reduce:transition-none
            `,
            isSelected
              ? "translate-y-0"
              : `
                translate-y-full
                group-focus-within:translate-y-0
                group-hover:translate-y-0
              `
          )}
          data-testid="nft-card-name"
          title={nft.metadata.name}
        >
          {nft.metadata.name}
        </div>
      )}
      {badge && (
        <NFTOwnedCountBadge
          balance={nft.balance}
          className={badgeClassName}
        />
      )}
    </div>
  );
};
