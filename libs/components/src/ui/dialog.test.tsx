import { Dialog, Drawer, Portal } from ".";
import { fireEvent, render, screen } from "../testUtils";

type OpenChangeHandler = (details: { open: boolean }) => void;

const renderDialog = (
  onOpenChange: OpenChangeHandler,
  closeOnInteractOutside?: boolean
) =>
  render(
    <Dialog.Root
      closeOnInteractOutside={closeOnInteractOutside}
      onOpenChange={onOpenChange}
      open
      placement="center"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner data-testid="dialog-positioner">
          <Dialog.Content>
            <Dialog.Body>dialog content</Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );

const renderDrawer = (onOpenChange: OpenChangeHandler, closeOnInteractOutside?: boolean) =>
  render(
    <Drawer.Root
      closeOnInteractOutside={closeOnInteractOutside}
      onOpenChange={onOpenChange}
      open
      placement="end"
    >
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner data-testid="drawer-positioner">
          <Drawer.Content>
            <Drawer.Body>drawer content</Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );

describe("Dialog", () => {
  it("closes when clicking outside its content", () => {
    const onOpenChange = vi.fn();
    renderDialog(onOpenChange);

    fireEvent.click(screen.getByTestId("dialog-positioner"));

    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
  });

  it("doesn't close when clicking outside its content if closeOnInteractOutside is false", () => {
    const onOpenChange = vi.fn();
    renderDialog(onOpenChange, false);

    fireEvent.click(screen.getByTestId("dialog-positioner"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("doesn't close when clicking inside its content", () => {
    const onOpenChange = vi.fn();
    renderDialog(onOpenChange);

    fireEvent.click(screen.getByText("dialog content"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("Drawer", () => {
  it("closes when clicking outside its content", () => {
    const onOpenChange = vi.fn();
    renderDrawer(onOpenChange);

    fireEvent.click(screen.getByTestId("drawer-positioner"));

    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
  });

  it("doesn't close when clicking outside its content if closeOnInteractOutside is false", () => {
    const onOpenChange = vi.fn();
    renderDrawer(onOpenChange, false);

    fireEvent.click(screen.getByTestId("drawer-positioner"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("doesn't close when clicking inside its content", () => {
    const onOpenChange = vi.fn();
    renderDrawer(onOpenChange);

    fireEvent.click(screen.getByText("drawer content"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
