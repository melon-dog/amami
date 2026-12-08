import { type NFTBalanceWithOwner, thumbnailUri } from "@amami/core";
import { getIPFSurl, parsePkh } from "@amami/tezos";
import { Card, Image, cn } from "@amami/components";

import { memo } from "react";

import { AddressPill } from "../../components/AddressPill/AddressPill";

export const NFTCard = memo(function NFTCard({
  nft,
  isSelected,
  onSelect,
}: {
  nft: NFTBalanceWithOwner;
  isSelected?: boolean;
  onSelect?: (nft: NFTBalanceWithOwner) => void;
}) {
  const url = getIPFSurl(thumbnailUri(nft));
  const fallbackUrl = getIPFSurl(nft.displayUri);
  const name = nft.metadata.name;

  return (
    <Card.Root
      className="flex cursor-pointer flex-col rounded-lg min-block-0"
      data-testid={`nft-card${isSelected ? "-selected" : ""}`}
      onClick={() => onSelect?.(nft)}
    >
      <Card.Body
        className={cn(
          `
            relative flex flex-1 flex-col rounded-lg border bg-gray-900 p-4
            min-block-0
            hover:bg-gray-700
            motion-safe:transition-[background-color,border-color]
            motion-safe:duration-150
          `,
          isSelected ? "border-orange-light" : `
            border-transparent
            hover:border-gray-500
          `
        )}
      >
        <div className="
          @container-size flex flex-1 items-center justify-center min-block-0
        ">
          <Image
            alt={name ?? ""}
            className="
              aspect-square rounded-sm object-cover block-[min(100cqw,100cqh)]
              inline-[min(100cqw,100cqh)]
            "
            data-testid="nft-image"
            fallbackSrc={fallbackUrl}
            src={url}
          />
        </div>
        {/* TODO: make a separate component to be shared between this and the drawer NFT card */}
        {Number(nft.balance) > 1 && (
          <p
            className="
              absolute z-3 ms-2.5 -mbs-9 inline rounded-lg
              bg-[rgba(33,33,33,0.75)] px-2 pbs-px text-[14px] block-6
            "
            data-testid="nft-owned-count"
          >
            {"x" + nft.balance}
          </p>
        )}
        <div className="overflow-hidden" data-testid="nft-card-name">
          <h2 className="mbs-3.75 mbe-2 truncate text-sm font-semibold">
            {name}
          </h2>
        </div>

        <AddressPill address={parsePkh(nft.owner)} />
      </Card.Body>
    </Card.Root>
  );
});
