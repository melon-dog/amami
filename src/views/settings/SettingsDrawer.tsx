import { Drawer, Portal, useDisclosure } from "@amami/components";
import { type ComponentProps, type ReactNode } from "react";

import { SettingsCardWithDrawerIcon } from "../../components/SettingsRows";
import { SettingsDrawerHeader } from "./SettingsDrawerHeader";

type DrawerBodyProps = ComponentProps<typeof Drawer.Body> & {
  "data-testid"?: string;
};

type SettingsDrawerProps = {
  bodyProps?: DrawerBodyProps;
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
};

const SettingsDrawer = ({ bodyProps, children, onClose, open, title }: SettingsDrawerProps) => (
  <Drawer.Root
    onOpenChange={e => {
      if (!e.open) {
        onClose();
      }
    }}
    open={open}
    preventScroll={false}
  >
    <Portal>
      <Drawer.Backdrop />
      <Drawer.Positioner>
        <Drawer.Content>
          <Drawer.Body {...bodyProps}>
            <SettingsDrawerHeader onClose={onClose} title={title} />
            {children}
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Positioner>
    </Portal>
  </Drawer.Root>
);

type SettingsDrawerCardProps = {
  bodyProps?: DrawerBodyProps;
  children: ReactNode;
  left: string;
  title: string;
};

/** Settings row that opens a drawer with a shared header and body shell. */
export const SettingsDrawerCard = ({
  bodyProps,
  children,
  left,
  title,
}: SettingsDrawerCardProps) => {
  const { open, onClose, onOpen } = useDisclosure();

  return (
    <>
      <SettingsCardWithDrawerIcon left={left} isSelected={open} onClick={onOpen} />
      <SettingsDrawer bodyProps={bodyProps} onClose={onClose} open={open} title={title}>
        {children}
      </SettingsDrawer>
    </>
  );
};
