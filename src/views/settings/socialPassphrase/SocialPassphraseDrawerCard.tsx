import { Drawer, Portal, useDisclosure } from "@amami/components";
import { useIsSocialPassphraseSet } from "@amami/state";

import { SocialPassphraseDrawerBody } from "./SocialPassphraseDrawerBody";
import { SettingsCardWithDrawerIcon } from "../../../components/ClickableCard";
import { DrawerTopButtons } from "../../../components/DrawerTopButtons";

export const SocialPassphraseDrawerCard = () => {
  const isSocialPassphraseSet = useIsSocialPassphraseSet();
  const { open: isDrawerOpen, onClose: closeDrawer, onOpen: openDrawer } = useDisclosure();

  if (!isSocialPassphraseSet) {
    return null;
  }

  return (
    <>
      <SettingsCardWithDrawerIcon
        left="Social Passphrase"
        isSelected={isDrawerOpen}
        onClick={openDrawer}
      />
      <Drawer.Root
        onOpenChange={e => {
          if (!e.open) {
            closeDrawer();
          }
        }}
        open={isDrawerOpen}
        placement="end"
        preventScroll={false}
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Body data-testid="drawer-body">
                <DrawerTopButtons onClose={closeDrawer} />
                <SocialPassphraseDrawerBody />
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
