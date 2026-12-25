import { type NFTBalance, fullId, sortedByLastUpdate } from "@amami/core";
import { type RawPkh } from "@amami/tezos";

import { type ComponentProps, type FC } from "react";
import { Link } from "react-router";

import { ViewAllLink } from "./ViewAllLink";
import { NoNFTs } from "../../NoItems";
import { NFTPreview } from "../../NFTPreview";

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
        {displayedNFTs.map(nft => (
          <Link
            className="
              group block
              focus-visible:outline-2 focus-visible:outline-primary
            "
            key={`${owner}:${fullId(nft)}`}
            data-testid="nft-link"
            to={`/home/${owner}/${fullId(nft)}`}
          >
            <NFTPreview
              badgeClassName="
                inset-s-1 inset-bs-1 block-5
                opacity-0
                group-focus-within:opacity-100
                group-hover:opacity-100
                motion-safe:transition-opacity motion-safe:duration-200
              "
              className="aspect-square inline-full"
              imageClassName="block-full inline-full"
              nft={nft}
              maxSource="thumbnail"
            />
          </Link>
        ))}
      </div>
      {nfts.length > MAX_NFTS_SIZE && <ViewAllLink className="mbe-10" owner={owner} to="/nfts" />}
    </>
  );
};
