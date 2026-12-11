import { type NFTBalance, thumbnailUri } from "@amami/core";
import { getIPFSurl } from "@amami/tezos";
import { Image, cn } from "@amami/components";

import { NFTOwnedCountBadge } from "./NFTOwnedCountBadge";

export const NFTPreview = ({
  badgeClassName,
  className,
  imageClassName,
  isSelected = false,
  nft,
}: {
  badgeClassName?: string;
  className?: string;
  imageClassName?: string;
  isSelected?: boolean;
  nft: NFTBalance;
}) => (
  <div
    className={cn("relative overflow-hidden rounded-sm", className)}
    data-testid="nft-preview"
  >
    <Image
      alt={nft.metadata.name ?? ""}
      className={cn("aspect-square object-cover", imageClassName)}
      data-testid="nft-image"
      fallbackSrc={getIPFSurl(nft.displayUri)}
      src={getIPFSurl(thumbnailUri(nft))}
    />
    {nft.metadata.name && (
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
    <NFTOwnedCountBadge
      balance={nft.balance}
      className={badgeClassName}
    />
  </div>
);
