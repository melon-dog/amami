import { type Account, fullId } from "@amami/core";
import { useAccountNfts } from "@amami/state";
import { Drawer, Portal, useDisclosure } from "@amami/components";

import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

import { AccountsList } from "./AccountsList";
import { AccountCard } from "../../components/AccountDrawer";
import { accountDrawerBackground } from "../../components/AccountDrawer/account-drawer-background";
import { DerivationInfoButton } from "../../components/AccountDrawer/DerivationInfo";
import { CloseDrawerButton } from "../../components/CloseDrawerButton";
import { NFTDrawerBody } from "../nfts/NFTDrawerBody";

export const AccountListWithDrawer = () => {
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);

  const { ownerPkh, nftId } = useParams();
  const ownerNfts = useAccountNfts(ownerPkh ?? "");
  const drawerNFT = ownerPkh
    ? ownerNfts.find(nft => fullId(nft) === nftId)
    : undefined;
  const isNFT = !!drawerNFT;

  const { open, onOpen: openDrawer, onClose } = useDisclosure({ defaultOpen: isNFT });

  const navigate = useNavigate();
  const closeDrawer = useCallback(() => {
    void onClose();
  }, [onClose]);

  const handleExitComplete = useCallback(() => {
    setSelectedAccount(null);
    void navigate("/home");
  }, [navigate]);

  // For some reason the drawer doesn't close on esc for this particular component
  // Until we figure out why, we'll have this crutch
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDrawer();
      }
    };
    document.addEventListener("keydown", handleEsc);

    return () => document.removeEventListener("keydown", handleEsc);
  }, [closeDrawer]);

  const selectAccount = useCallback(
    (account: Account) => {
      setSelectedAccount(account);
      openDrawer();
    },
    [openDrawer]
  );

  return (
    <>
      <AccountsList
        onSelectAccount={selectAccount}
        selectedAccountPkh={selectedAccount?.address.pkh}
      />
      <Drawer.Root
        onExitComplete={handleExitComplete}
        onOpenChange={e => {
          if (!e.open) {
            closeDrawer();
          }
        }}
        open={open}
        placement="end"
        preventScroll={false}
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              {ownerPkh && drawerNFT && (
                <Drawer.Body>
                  <NFTDrawerBody
                    nft={{ ...drawerNFT, owner: ownerPkh }}
                    onCloseDrawer={closeDrawer}
                  />
                </Drawer.Body>
              )}
              {!isNFT && selectedAccount && (
                <Drawer.Body
                  className="overflow-hidden overflow-y-scroll pe-0!"
                  style={{ background: accountDrawerBackground(selectedAccount) }}
                >
                  <div className="flex justify-end pe-6 inline-full">
                    <DerivationInfoButton className="me-1.25" account={selectedAccount} />
                    <CloseDrawerButton onClose={closeDrawer} />
                  </div>
                  <AccountCard
                    accountPkh={selectedAccount.address.pkh}
                    onCloseDrawer={closeDrawer}
                  />
                </Drawer.Body>
              )}
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
