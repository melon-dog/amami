import { RenameRemoveMenu } from "./RenameRemoveMenu";
import { act, render, screen, userEvent } from "../mocks/testUtils";

describe("<RenameRemoveMenu />", () => {
  it("rename and remove button works", async () => {
    const user = userEvent.setup();
    const mockOnRename = vi.fn();
    const mockOnRemove = vi.fn();
    render(<RenameRemoveMenu onRemove={mockOnRemove} onRename={mockOnRename} />);

    const trigger = screen.getByTestId("popover-cta");
    expect(trigger).toHaveAccessibleName("More options");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await act(() => user.click(trigger));
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await act(() => user.click(screen.getByText("Rename")));

    expect(mockOnRename).toHaveBeenCalled();

    await act(() => user.click(screen.getByText("Remove")));

    expect(mockOnRemove).toHaveBeenCalled();
  });

  it("hides remove button", async () => {
    const user = userEvent.setup();
    const mockOnRename = vi.fn();
    render(<RenameRemoveMenu onRename={mockOnRename} />);

    await act(() => user.click(screen.getByTestId("popover-cta")));

    expect(screen.getByText("Rename")).toBeInTheDocument();
    expect(screen.queryByText("Remove")).not.toBeInTheDocument();
  });

  it("hide button works without a remove action", async () => {
    const user = userEvent.setup();
    const mockOnRename = vi.fn();
    const mockOnHide = vi.fn();
    render(<RenameRemoveMenu onHide={mockOnHide} onRename={mockOnRename} />);

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByText("Hide")));

    expect(mockOnHide).toHaveBeenCalled();
    expect(screen.queryByText("Remove")).not.toBeInTheDocument();
  });
});
