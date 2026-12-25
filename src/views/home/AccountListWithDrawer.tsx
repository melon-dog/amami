import { type Account, fullId } from "@amami/core";
import { useAccountNfts, useGetOwnedAccountSafe } from "@amami/state";
import { Drawer, Portal } from "@amami/components";

import { useCallback } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";

import { AccountsList } from "./AccountsList";
import { AccountCard } from "../../components/AccountDrawer";
import { Identicon } from "../../components/Identicon";
import { parseAssetsPanelTab } from "../../components/AccountDrawer/AssetsPanel/AssetsPanel";
import { NFTDrawerBody } from "../nfts/NFTDrawerBody";

export const AccountListWithDrawer = () => {
  const { ownerPkh, nftId } = useParams();
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const getOwnedAccount = useGetOwnedAccountSafe();
  const selectedAccount = ownerPkh ? getOwnedAccount(ownerPkh) : undefined;
  const ownerNfts = useAccountNfts(ownerPkh ?? "");
  const drawerNFT = ownerPkh
    ? ownerNfts.find(nft => fullId(nft) === nftId)
    : undefined;
  const isNFT = !!drawerNFT;

  const navigate = useNavigate();
  const closeDrawer = useCallback(() => {
    if (ownerPkh) {
      void navigate(isNFT ? `/home/${ownerPkh}` : "/home", { replace: true });
    }
  }, [isNFT, navigate, ownerPkh]);

  const selectAccount = useCallback(
    (account: Account) => {
      void navigate(`/home/${account.address.pkh}`);
    },
    [navigate]
  );

  return (
    <>
      <AccountsList
        onSelectAccount={selectAccount}
        selectedAccountPkh={selectedAccount?.address.pkh}
      />
      <Drawer.Root
        onOpenChange={e => {
          if (!e.open) {
            closeDrawer();
          }
        }}
        open={selectedAccount !== undefined}
        preventScroll={false}
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              {selectedAccount && (
                <div className="relative flex-1 overflow-hidden min-block-0">
                  <div
                    aria-hidden={isNFT}
                    className={`
                      absolute inset-0 flex flex-col min-block-0
                      motion-safe:transition-[opacity,transform]
                      motion-safe:duration-200 motion-safe:ease-out
                      ${isNFT
                        ? "pointer-events-none -translate-x-4 opacity-0"
                        : "translate-x-0 opacity-100"}
                    `}
                    data-testid="account-drawer-account-layer"
                    inert={isNFT}
                  >
                    <div
                      aria-hidden="true"
                      className="
                        pointer-events-none absolute inset-0 z-0 overflow-hidden
                        opacity-20 blur-xl block-64
                      "
                      data-testid="account-drawer-background"
                      style={{
                        maskImage: "linear-gradient(to bottom, black 0%, transparent 256px)",
                      }}
                    >
                      <Identicon
                        address={selectedAccount.address}
                        identiconSize={256}
                        stretch
                      />
                    </div>
                    <Drawer.Body
                      className="
                        relative z-10 overflow-hidden overflow-y-scroll
                        bg-transparent pe-0!
                      "
                    >
                      <AccountCard
                        accountPkh={selectedAccount.address.pkh}
                        initialAssetsTab={parseAssetsPanelTab(requestedTab)}
                        onCloseDrawer={closeDrawer}
                      />
                    </Drawer.Body>
                  </div>
                  {drawerNFT && (
                    <div className="
                      absolute inset-0 flex animate-content-in flex-col
                      min-block-0
                    ">
                      <Drawer.Body className="flex flex-col">
                        <NFTDrawerBody
                          closeLabel="Back to account"
                          nft={{ ...drawerNFT, owner: selectedAccount.address.pkh }}
                          onCloseDrawer={closeDrawer}
                        />
                      </Drawer.Body>
                    </div>
                  )}
                </div>
              )}
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
