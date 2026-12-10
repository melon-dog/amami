import { type NFTBalanceWithOwner, fullId } from "@amami/core";
import { parsePkh } from "@amami/tezos";

import { NFTDrawerCard } from "./NFTDrawerCard";
import { AddressPill } from "../../components/AddressPill/AddressPill";
import { CloseDrawerButton } from "../../components/CloseDrawerButton";

export const NFTDrawerBody = ({
  nft,
  onCloseDrawer,
  closeLabel,
}: {
  nft: NFTBalanceWithOwner;
  onCloseDrawer: () => void;
  closeLabel?: string;
}) => (
  <>
    <div
      className="flex items-center justify-between pbe-5.5 text-gray-400"
      data-testid="nft-drawer-body"
    >
      <AddressPill address={parsePkh(nft.owner)} />
      <CloseDrawerButton ariaLabel={closeLabel} onClose={onCloseDrawer} />
    </div>
    <NFTDrawerCard key={`${nft.owner}:${fullId(nft)}`} nft={nft} />
  </>
);
