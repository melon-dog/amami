import { Image, cn } from "@amami/components";
import {
  type NFTBalanceWithOwner,
  artifactUri,
  mimeType,
  thumbnailUri,
  tokenName,
} from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

import { type ReactNode, useState } from "react";

type LargeMedia = { kind: "image" | "video"; src: string };

/**
 * Returns the media to try after the thumbnail, in priority order: the artifact
 * when it can be displayed, and `displayUri` as a still-image fallback.
 */
const getLargeMediaCandidates = (
  nft: NFTBalanceWithOwner,
  thumbnailUrl: string | undefined
): LargeMedia[] => {
  const artifactUrl = getIPFSurl(artifactUri(nft));
  const displayUrl = getIPFSurl(nft.displayUri);
  const mime = mimeType(nft)?.toLowerCase() ?? "";
  const candidates: LargeMedia[] = [];

  if (artifactUrl) {
    if (mime.startsWith("video/")) {
      candidates.push({ kind: "video", src: artifactUrl });
    } else if (!mime || mime.startsWith("image/")) {
      candidates.push({ kind: "image", src: artifactUrl });
    }
  }

  const displayIsAlreadyCandidate = candidates.some(
    candidate => candidate.kind === "image" && candidate.src === displayUrl
  );

  if (displayUrl && displayUrl !== thumbnailUrl && !displayIsAlreadyCandidate) {
    candidates.push({ kind: "image", src: displayUrl });
  }

  return candidates;
};

/**
 * Drawer preview that shows the thumbnail immediately and swaps it for the
 * large media once it is ready to be displayed. If no large media can be
 * loaded (videos that fail, HTML artifacts, broken URLs...) the thumbnail
 * remains visible.
 */
export const NFTDrawerMedia = ({
  nft,
  children,
}: {
  nft: NFTBalanceWithOwner;
  children?: ReactNode;
}) => {
  const thumbnailUrl = getIPFSurl(thumbnailUri(nft));
  const displayUrl = getIPFSurl(nft.displayUri);
  const candidates = getLargeMediaCandidates(nft, thumbnailUrl);
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [isLargeVisible, setIsLargeVisible] = useState(false);

  const candidate = candidates.at(candidateIndex);
  const name = tokenName(nft);

  const onLargeLoad = () => setIsLargeVisible(true);
  const onLargeError = () => {
    setIsLargeVisible(false);
    setCandidateIndex(index => index + 1);
  };

  const largeClassName = cn(
    `
      absolute inset-bs-0 z-2 object-contain block-121.5 inline-121.5
      motion-safe:transition-opacity
    `,
    isLargeVisible ? "opacity-100" : "opacity-0"
  );

  return (
    <div className="
      relative overflow-hidden rounded-sm block-121.5 inline-121.5
    ">
      <Image
        alt=""
        aria-hidden="true"
        className="
          absolute inset-bs-0 z-0 object-contain blur-[20px] block-121.5
          inline-121.5
        "
        fallbackSrc={displayUrl}
        src={thumbnailUrl}
      />
      <Image
        alt={name ?? ""}
        className={cn(
          `
            absolute inset-bs-0 z-1 object-contain block-121.5 inline-121.5
            motion-safe:transition-opacity
          `,
          isLargeVisible ? "opacity-0" : "opacity-100"
        )}
        data-testid="nft-image"
        fallbackSrc={displayUrl}
        src={thumbnailUrl}
      />
      {candidate?.kind === "image" && (
        <Image
          alt=""
          className={largeClassName}
          data-testid="nft-large-image"
          fetchPriority="low"
          key={candidate.src}
          onError={onLargeError}
          onLoad={onLargeLoad}
          src={candidate.src}
        />
      )}
      {candidate?.kind === "video" && (
        <video
          autoPlay
          className={largeClassName}
          data-testid="nft-large-video"
          key={candidate.src}
          loop
          muted
          onCanPlay={onLargeLoad}
          onError={onLargeError}
          playsInline
          src={candidate.src}
        />
      )}
      {children}
    </div>
  );
};
