import {
  type NFTBalance,
  type NFTBalanceWithOwner,
  fullId,
  sortedByLastUpdate,
} from "@amami/core";
import { type RawPkh } from "@amami/tezos";

import { NFTCard } from "./NFTCard";
import { useProgressiveReveal } from "../../utils/useProgressiveReveal";

const INITIAL_VISIBLE_NFTS = 20;
const NFTS_BATCH = 10;

export const NFTGallery = ({
  nftsByOwner,
  selectedNFT,
  onSelectNFT,
}: {
  nftsByOwner: Record<RawPkh, NFTBalance[] | undefined>;
  selectedNFT?: NFTBalanceWithOwner;
  onSelectNFT?: (nft: NFTBalanceWithOwner) => void;
}) => {
  const allNFTs = Object.entries(nftsByOwner).flatMap(([owner, nfts]) =>
    (nfts || []).map(nft => ({ owner, ...nft }))
  );
  const sortedNFTs = sortedByLastUpdate(allNFTs);
  const ownersKey = Object.keys(nftsByOwner).sort().join("|");

  // Remount when the selected accounts change: back to the top of the gallery.
  return (
    <NFTGalleryContent
      key={ownersKey}
      onSelectNFT={onSelectNFT}
      selectedNFT={selectedNFT}
      sortedNFTs={sortedNFTs}
    />
  );
};

const NFTGalleryContent = ({
  onSelectNFT,
  selectedNFT,
  sortedNFTs,
}: {
  onSelectNFT?: (nft: NFTBalanceWithOwner) => void;
  selectedNFT?: NFTBalanceWithOwner;
  sortedNFTs: NFTBalanceWithOwner[];
}) => {
  const { containerProps, visibleCount } = useProgressiveReveal({
    batchSize: NFTS_BATCH,
    initialCount: INITIAL_VISIBLE_NFTS,
    itemCount: sortedNFTs.length,
  });

  return (
    <div
      {...containerProps}
      className="
        mbe-6 flex-1 animate-content-in overflow-y-auto pe-6 min-block-0
      "
      data-testid="nft-gallery"
    >
      <div className="
        grid grid-cols-2 content-start gap-4
        lg:grid-cols-5
      ">
        {sortedNFTs.slice(0, visibleCount).map(nft => (
          <NFTCard
            isSelected={
              !!selectedNFT &&
              fullId(selectedNFT) === fullId(nft) &&
              selectedNFT.owner === nft.owner
            }
            key={`${nft.owner}:${fullId(nft)}`}
            nft={nft}
            onSelect={onSelectNFT}
          />
        ))}
      </div>
    </div>
  );
};
