import {
  type NFTBalance,
  artifactUri,
  displayImageUri,
  isPlaceholderNftUri,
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
 *
 * When any of the NFT's media URIs is a placeholder CID the ceiling is
 * raised to the artifact and the placeholder stages are skipped, so the real
 * artwork is shown instead of the shared stub image. `artifactUrl` overrides
 * the artifact stage (callers that only trust gateway URLs pass their own, or
 * `null` to disable the stage entirely).
 */
export const NFTPreview = ({
  artifactUrl,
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
  artifactUrl?: string | null;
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
    const thumbnailUriValue = thumbnailUri(nft);
    const displayUriValue = displayImageUri(nft);
    const artifactUriValue = artifactUri(nft);
    const artifactStageUrl =
      artifactUrl === undefined ? getIPFSurl(artifactUriValue) : artifactUrl;
    const artifactIsPlaceholder =
      isPlaceholderNftUri(artifactUriValue) ||
      (typeof artifactStageUrl === "string" && isPlaceholderNftUri(artifactStageUrl));
    const artifactIsVideo = (mimeType(nft) ?? "").toLowerCase().startsWith("video/");

    const placeholderStages = [
      isPlaceholderNftUri(thumbnailUriValue),
      isPlaceholderNftUri(displayUriValue),
      artifactIsPlaceholder,
    ];
    // A placeholder always raises the target to the artifact.
    const ceiling = placeholderStages.some(Boolean)
      ? SOURCE_ORDER.length - 1
      : SOURCE_ORDER.indexOf(maxSource);

    const urls = [
      getIPFSurl(thumbnailUriValue),
      getIPFSurl(displayUriValue),
      artifactStageUrl,
    ];

    const ladder: string[] = [];
    urls.slice(0, ceiling + 1).forEach((url, index) => {
      const isSkippedArtifact =
        index === 2 && (artifactUrl === null || (artifactUrl === undefined && artifactIsVideo));

      if (placeholderStages[index] || isSkippedArtifact || !url || ladder.includes(url)) {
        return;
      }
      ladder.push(url);
    });

    // Never render nothing: fall back to the thumbnail if every stage is a placeholder.
    if (ladder.length === 0 && urls[0]) {
      ladder.push(urls[0]);
    }

    return ladder;
  }, [artifactUrl, maxSource, nft]);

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
