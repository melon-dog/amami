import { Drawer, Portal, useDisclosure } from "@amami/components";

import { PreferencesDrawerBody } from "./PreferencesDrawerBody";
import { SettingsCardWithDrawerIcon } from "../../../components/ClickableCard";
import { DrawerTopButtons } from "../../../components/DrawerTopButtons";

export const PreferencesDrawerCard = () => {
  const { open: isDrawerOpen, onClose: closeDrawer, onOpen: openDrawer } = useDisclosure();

  return (
    <>
      <SettingsCardWithDrawerIcon
        left="Preferences"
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
              <Drawer.Body>
                <DrawerTopButtons onClose={closeDrawer} />
                <PreferencesDrawerBody />
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
