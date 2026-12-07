import { type Account, type NFTBalance } from "@amami/core";
import { useAccountNfts } from "@amami/state";

import { NFTsGrid } from "./NFTsGrid";

export const NftsTab = ({
  account,
  nfts: nftsProp,
}: {
  account: Account;
  nfts?: NFTBalance[];
}) => {
  const accountNfts = useAccountNfts(account.address.pkh);
  const nfts = nftsProp ?? accountNfts;

  return <NFTsGrid className="grid-cols-3" nfts={nfts} owner={account.address.pkh} />;
};
