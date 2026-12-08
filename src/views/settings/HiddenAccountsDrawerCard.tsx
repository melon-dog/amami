import { Drawer, Portal, useDisclosure } from "@amami/components";

import { HiddenAccountsDrawerBody } from "./HiddenAccountsDrawerBody";
import { SettingsCardWithDrawerIcon } from "../../components/ClickableCard";
import { DrawerTopButtons } from "../../components/DrawerTopButtons";

export const HiddenAccountsDrawerCard = () => {
  const { open: isDrawerOpen, onClose: closeDrawer, onOpen: openDrawer } = useDisclosure();

  return (
    <>
      <SettingsCardWithDrawerIcon
        left="Hidden accounts"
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
                <HiddenAccountsDrawerBody />
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
