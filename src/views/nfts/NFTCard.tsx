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
      className="group flex cursor-pointer flex-col min-block-0"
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
      <div className="
        @container-size flex flex-1 items-center justify-center min-block-0
      ">
        <NFTPreview
          badgeClassName="inset-s-2.5 inset-bs-2.5 block-6 pbs-px text-[14px]"
          className="block-[min(100cqw,100cqh)] inline-[min(100cqw,100cqh)]"
          imageClassName="block-full inline-full"
          isSelected={isSelected}
          nft={nft}
        />
      </div>
    </div>
  );
});
