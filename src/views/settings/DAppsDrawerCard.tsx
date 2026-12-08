import { useAddPeer } from "@amami/state";
import { Button, Drawer, Portal, useDisclosure } from "@amami/components";

import { SettingsCardWithDrawerIcon } from "../../components/ClickableCard";
import { DrawerTopButtons } from "../../components/DrawerTopButtons";
import { BeaconPeers } from "../../utils/beacon/BeaconPeers";

export const DAppsDrawerCard = () => {
  const { open, onClose: closeDrawer, onOpen } = useDisclosure();
  const addPeer = useAddPeer();

  return (
    <>
      <SettingsCardWithDrawerIcon left="dApps" isSelected={open} onClick={onOpen} />
      <Drawer.Root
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
              <Drawer.Body data-testid="drawer-body">
                <DrawerTopButtons onClose={closeDrawer} />
                <div>
                  <div className="flex items-center justify-between block-24">
                    <h2 className="font-semibold">dApps</h2>
                  </div>
                  <Button
                    className="cursor-pointer"
                    onClick={() => navigator.clipboard.readText().then(text => addPeer(text))}
                  >
                    Connect with Pairing Request
                  </Button>
                  <p className="mbs-4 mbe-8 text-gray-400">
                    or open a deeplink from inside the dApp...
                  </p>
                  <BeaconPeers />
                </div>
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
