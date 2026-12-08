import { IconButton, useMediaQuery } from "@amami/components";
import {
  type NFTBalance,
  type NFTBalanceWithOwner,
  fullId,
  sortedByLastUpdate,
} from "@amami/core";
import { type RawPkh } from "@amami/tezos";

import { useEffect, useState } from "react";

import { NFTCard } from "./NFTCard";
import { ChevronRightIcon } from "../../assets/icons";

const DESKTOP_QUERY = "(min-width: 62rem)";
const DESKTOP_PAGE_SIZE = 8;
const COMPACT_PAGE_SIZE = 4;

type SlideDirection = 1 | -1;

export const NFTGallery = ({
  nftsByOwner,
  selectedNFT,
  onSelectNFT,
}: {
  nftsByOwner: Record<RawPkh, NFTBalance[] | undefined>;
  selectedNFT?: NFTBalanceWithOwner;
  onSelectNFT?: (nft: NFTBalanceWithOwner) => void;
}) => {
  const [isDesktop] = useMediaQuery([DESKTOP_QUERY]);
  const pageSize = isDesktop ? DESKTOP_PAGE_SIZE : COMPACT_PAGE_SIZE;

  const allNFTs = Object.entries(nftsByOwner).flatMap(([owner, nfts]) =>
    (nfts || []).map(nft => ({ owner, ...nft }))
  );
  const sortedNFTs = sortedByLastUpdate(allNFTs);
  const pageCount = Math.max(1, Math.ceil(sortedNFTs.length / pageSize));

  const [page, setPage] = useState(0);
  const [pendingPage, setPendingPage] = useState<number | null>(null);
  const [direction, setDirection] = useState<SlideDirection>(1);

  const ownersKey = Object.keys(nftsByOwner).sort().join("|");

  // Keep the page valid if the number of NFTs shrinks while browsing.
  useEffect(() => {
    if (page > pageCount - 1) {
      setPage(pageCount - 1);
      setPendingPage(null);
    } else if (pendingPage !== null && pendingPage > pageCount - 1) {
      setPendingPage(null);
    }
  }, [page, pageCount, pendingPage]);

  // Reset to the first page whenever the selected accounts or the page size change.
  // Declared after the clamp effect so the reset takes precedence.
  useEffect(() => {
    setPage(0);
    setPendingPage(null);
  }, [ownersKey, pageSize]);

  const currentPage = Math.min(page, pageCount - 1);
  const targetPage =
    pendingPage === null ? currentPage : Math.min(pendingPage, pageCount - 1);
  const isSliding = pendingPage !== null && targetPage !== currentPage;

  const slideTo = (nextPage: number, nextDirection: SlideDirection) => {
    if (isSliding || nextPage < 0 || nextPage >= pageCount || nextPage === currentPage) {
      return;
    }

    setDirection(nextDirection);
    setPendingPage(nextPage);
  };

  const pages = isSliding
    ? direction === 1
      ? [currentPage, targetPage]
      : [targetPage, currentPage]
    : [currentPage];

  const slideClass = isSliding
    ? direction === 1
      ? "animate-nft-page-forward"
      : "animate-nft-page-backward"
    : "";

  return (
    <div className="
      flex flex-1 flex-col min-block-0
      motion-safe:animate-content-in
    ">
      <div className="flex-1 overflow-hidden min-block-0">
        <div
          className={`
            flex gap-4 block-full
            ${slideClass}
          `}
          data-testid="nft-gallery-track"
          onAnimationEnd={event => {
            if (event.target !== event.currentTarget || pendingPage === null) {
              return;
            }

            setPage(targetPage);
            setPendingPage(null);
          }}
        >
          {pages.map(pageIndex => (
            <div
              className="
                grid shrink-0 grid-cols-2 grid-rows-2 gap-4 block-full
                inline-full min-block-0
                lg:grid-cols-4
              "
              data-testid={`nft-gallery-page-${pageIndex}`}
              key={pageIndex}
            >
              {sortedNFTs
                .slice(pageIndex * pageSize, pageIndex * pageSize + pageSize)
                .map(nft => (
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
          ))}
        </div>
      </div>

      {pageCount > 1 && (
        <div className="
          mbs-6 mbe-4 flex shrink-0 items-center justify-center gap-3
        ">
          <IconButton
            aria-label="Previous NFTs"
            data-testid="nfts-prev-page"
            disabled={targetPage === 0 || isSliding}
            onClick={() => slideTo(currentPage - 1, -1)}
            size="sm"
            variant="circle"
          >
            <ChevronRightIcon className="rotate-180 block-4 inline-4" stroke="currentcolor" />
          </IconButton>
          <p
            aria-live="polite"
            className="font-mono text-sm text-gray-400"
            data-testid="nfts-page-indicator"
          >
            {targetPage + 1} / {pageCount}
          </p>
          <IconButton
            aria-label="Next NFTs"
            data-testid="nfts-next-page"
            disabled={targetPage === pageCount - 1 || isSliding}
            onClick={() => slideTo(currentPage + 1, 1)}
            size="sm"
            variant="circle"
          >
            <ChevronRightIcon className="block-4 inline-4" stroke="currentcolor" />
          </IconButton>
        </div>
      )}
    </div>
  );
};
