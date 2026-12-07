import { type NFTBalance, type NFTBalanceWithOwner } from "@amami/core";
import { Drawer, Portal } from "@amami/components";
import { type RawPkh } from "@amami/tezos";

import { useEffect, useState } from "react";

import { NFTDrawerBody } from "./NFTDrawerBody";
import { NFTGallery } from "./NFTGallery";

export const NFTGalleryWithDrawer = ({
  nftsByOwner,
}: {
  nftsByOwner: Record<RawPkh, NFTBalance[] | undefined>;
}) => {
  const [drawerNFT, setDrawerNFT] = useState<NFTBalanceWithOwner | undefined>(undefined);

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerNFT(undefined);
      }
    };
    document.addEventListener("keydown", onEscape);

    return () => document.removeEventListener("keydown", onEscape);
  }, []);

  return (
    <>
      <NFTGallery
        nftsByOwner={nftsByOwner}
        onSelectNFT={setDrawerNFT}
        selectedNFT={drawerNFT}
      />

      <Drawer.Root
        onOpenChange={e => {
          if (!e.open) {
            setDrawerNFT(undefined);
          }
        }}
        open={!!drawerNFT}
        placement="end"
        preventScroll={false}
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Body>
                {drawerNFT && (
                  <NFTDrawerBody
                    nft={drawerNFT}
                    onCloseDrawer={() => setDrawerNFT(undefined)}
                  />
                )}
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
