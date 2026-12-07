import { type NFTBalanceWithOwner } from "@amami/core";
import { parsePkh } from "@amami/tezos";

import { NFTDrawerCard } from "./NFTDrawerCard";
import { AddressPill } from "../../components/AddressPill/AddressPill";
import { CloseDrawerButton } from "../../components/CloseDrawerButton";

export const NFTDrawerBody = ({
  nft,
  onCloseDrawer,
}: {
  nft: NFTBalanceWithOwner;
  onCloseDrawer: () => void;
}) => (
  <>
    <div
      className="flex items-center justify-between pbe-5.5 text-gray-400"
      data-testid="nft-drawer-body"
    >
      <AddressPill address={parsePkh(nft.owner)} />
      <CloseDrawerButton onClose={onCloseDrawer} />
    </div>
    <NFTDrawerCard nft={nft} />
  </>
);
