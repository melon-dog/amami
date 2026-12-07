import { useIsAssetsInitialized, useNftsByOwners } from "@amami/state";

import { every, sumBy } from "@amami/utils";

import { NFTGalleryWithDrawer } from "./NFTGalleryWithDrawer";
import { NftsSkeleton } from "./NftsSkeleton";
import { NoNFTs } from "../../components/NoItems";
import { usePageSubtitle } from "../../components/TopBar";
import { useAccountsFilter } from "../../components/useAccountsFilter";

export const NFTsView = () => {
  const { accountsFilter, selectedAccounts } = useAccountsFilter();
  const selectedPkhs = selectedAccounts.map(account => account.address.pkh);
  const nfts = useNftsByOwners(selectedPkhs);
  const isInitialized = useIsAssetsInitialized();

  const totalNFTs = sumBy(Object.values(nfts).flat(), nft => Number(nft?.balance || 0));

  const noNFTs = every(Object.values(nfts), nfts => !nfts || nfts.length === 0);

  usePageSubtitle(`(${totalNFTs})`);

  return (
    <div className="flex flex-col block-full min-block-0">
      {accountsFilter}

      {isInitialized && noNFTs ? (
        <NoNFTs size="lg" />
      ) : (
        <div className="flex flex-1 flex-col overflow-y-auto pe-6 min-block-0">
          {isInitialized ? <NFTGalleryWithDrawer nftsByOwner={nfts} /> : <NftsSkeleton />}
        </div>
      )}
    </div>
  );
};
