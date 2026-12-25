import { type NFT, thumbnailUri } from "@amami/core";
import { getIPFSurl, truncate } from "@amami/tezos";
import { AspectRatio, Image } from "@amami/components";

export const SendNFTRecapTile = ({ nft }: { nft: NFT }) => {
  const url = getIPFSurl(thumbnailUri(nft));
  return (
    <div className="inline-full" aria-label="nft">
      <div className="
        flex items-center rounded-sm bg-surface-raised p-3 block-15
      " data-testid="nft-name">
        <div className="shrink-0 block-7.5 inline-7.5">
          <AspectRatio className="inline-full" ratio={1}>
            <Image className="object-cover block-full inline-full" src={url} />
          </AspectRatio>
        </div>
        {nft.metadata.name && (
          <h2 className="ms-4 text-sm font-semibold">{truncate(nft.metadata.name, 45)}</h2>
        )}
      </div>
    </div>
  );
};
