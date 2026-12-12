import { type NFTBalanceWithOwner } from "@amami/core";

import { memo } from "react";

import { NFTPreview } from "../../components/NFTPreview";

export const NFTCard = memo(function NFTCard({
  nft,
  isSelected,
  onSelect,
}: {
  nft: NFTBalanceWithOwner;
  isSelected?: boolean;
  onSelect?: (nft: NFTBalanceWithOwner) => void;
}) {
  return (
    <div
      aria-label={
        onSelect ? `Open ${nft.metadata.name ?? "NFT"}` : undefined
      }
      className="group flex cursor-pointer flex-col"
      data-testid={`nft-card${isSelected ? "-selected" : ""}`}
      onClick={() => onSelect?.(nft)}
      onKeyDown={event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect?.(nft);
        }
      }}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
    >
      <NFTPreview
        badgeClassName="
          inset-s-2.5 inset-bs-2.5 block-6
          opacity-0
          group-focus-within:opacity-100
          group-hover:opacity-100
          motion-safe:transition-opacity motion-safe:duration-200
        "
        className="aspect-square inline-full"
        imageClassName="block-full inline-full"
        isSelected={isSelected}
        nft={nft}
        maxSource="display"
      />
    </div>
  );
});
