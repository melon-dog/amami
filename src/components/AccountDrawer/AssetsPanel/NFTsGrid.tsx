import { type NFTBalance, fullId, sortedByLastUpdate, thumbnailUri } from "@amami/core";
import { type RawPkh, getIPFSurl } from "@amami/tezos";
import { Card, Image } from "@amami/components";

import { type ComponentProps, type FC } from "react";
import { Link } from "react-router";

import { ViewAllLink } from "./ViewAllLink";
import { NoNFTs } from "../../NoItems";

const MAX_NFTS_SIZE = 18;

/**
 * Grid with NFTs to be displayed in the account drawer.
 *
 * Limits the number of displayed NFTs to {@link MAX_NFTS_SIZE}.
 *
 * Contains clickable NFT images. NFT drawer opens on clicking the image.
 *
 * @param owner - Address of the account for which the drawer was opened.
 * @param nfts - List of owner's NFTs.
 */
export const NFTsGrid: FC<{ owner: RawPkh; nfts: NFTBalance[] } & ComponentProps<"div">> = ({
  owner,
  nfts,
  className,
  ...props
}) => {
  if (nfts.length === 0) {
    return <NoNFTs size="md" />;
  }

  const displayedNFTs = sortedByLastUpdate(nfts).slice(0, MAX_NFTS_SIZE);

  return (
    <>
      <div {...props} className={`
        mbe-8.75 grid gap-3
        ${className ?? ""}
      `}>
        {displayedNFTs.map(nft => {
          const url = getIPFSurl(thumbnailUri(nft));
          const fallbackUrl = getIPFSurl(nft.displayUri);

          return (
            <Link
              key={`${owner}:${fullId(nft)}`}
              data-testid="nft-link"
              to={`/home/${owner}/${fullId(nft)}`}
            >
              <Card.Root className="
                border border-transparent bg-gray-800
                hover:border-gray-500 hover:bg-gray-700
              ">
                <Card.Body className="relative overflow-hidden rounded-md p-2">
                  {/* Same image treatment as {@link NFTCard} in the gallery */}
                  <Image
                    alt={nft.metadata.name ?? ""}
                    className="
                      aspect-square rounded-sm object-cover inline-full
                    "
                    data-testid="nft-image"
                    fallbackSrc={fallbackUrl}
                    src={url}
                  />
                  {/* TODO: make a separate component to be shared between this and the drawer NFT card */}
                  {Number(nft.balance) > 1 && (
                    <p
                      className="
                        absolute z-3 ms-1 -mbs-6 inline rounded-lg
                        bg-[rgba(33,33,33,0.75)] px-2 text-xs block-5
                      "
                      data-testid="nft-owned-count"
                    >
                      {"x" + nft.balance}
                    </p>
                  )}
                </Card.Body>
              </Card.Root>
            </Link>
          );
        })}
      </div>
      {nfts.length > MAX_NFTS_SIZE && <ViewAllLink className="mbe-10" owner={owner} to="/nfts" />}
    </>
  );
};
