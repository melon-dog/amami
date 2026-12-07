import { Drawer, Portal } from ".";
import { fireEvent, render, screen } from "../testUtils";

describe("Drawer", () => {
  const renderDrawer = (onOpenChange: (details: { open: boolean }) => void) =>
    render(
      <Drawer.Root onOpenChange={onOpenChange} open placement="end">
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

  it("closes when clicking outside its content", () => {
    const onOpenChange = vi.fn();
    renderDrawer(onOpenChange);

    fireEvent.click(screen.getByTestId("drawer-positioner"));

    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
  });

  it("doesn't close when clicking inside its content", () => {
    const onOpenChange = vi.fn();
    renderDrawer(onOpenChange);

    fireEvent.click(screen.getByText("drawer content"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
