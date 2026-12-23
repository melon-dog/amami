import { act, fireEvent, render, screen } from "../testUtils";

import { Menu, Popover, Tooltip } from "./popover";

describe("Tooltip", () => {
  afterEach(() => {
    delete document.documentElement.dataset.motion;
    vi.useRealTimers();
  });

  it("keeps the tooltip mounted while it animates out", () => {
    vi.useFakeTimers();
    document.documentElement.dataset.motion = "full";
    render(
      <Tooltip content="Helpful hint">
        <button type="button">Hover me</button>
      </Tooltip>
    );

    const trigger = screen.getByText("Hover me").parentElement!;

    act(() => fireEvent.mouseEnter(trigger));

    expect(screen.getByRole("tooltip")).toHaveClass("animate-popover-in");

    act(() => fireEvent.mouseLeave(trigger));

    expect(screen.getByRole("tooltip")).toHaveClass("motion-safe:animate-popover-out");

    act(() => vi.advanceTimersByTime(200));

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("describes its trigger while open", () => {
    render(
      <Tooltip content="Helpful hint">
        <button type="button">Hover me</button>
      </Tooltip>
    );

    const trigger = screen.getByRole("button", { name: "Hover me" });
    expect(trigger).not.toHaveAttribute("aria-describedby");

    fireEvent.mouseEnter(screen.getByText("Hover me").parentElement!);

    const tooltip = screen.getByRole("tooltip");

    expect(tooltip).toHaveAttribute("id");
    expect(trigger).toHaveAttribute("aria-describedby", tooltip.id);
  });
});

describe("Popover", () => {
  it("exposes its open state and kind on the trigger", () => {
    render(
      <Popover.Root>
        <Popover.Trigger>Open</Popover.Trigger>
        <Popover.Positioner>
          <Popover.Content>Content</Popover.Content>
        </Popover.Positioner>
      </Popover.Root>
    );

    const trigger = screen.getByRole("button", { name: "Open" });

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });
});

describe("Menu", () => {
  const renderMenu = () =>
    render(
      <Menu.Root open>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Positioner>
          <Menu.Content>
            <Menu.Item>First</Menu.Item>
            <Menu.Item>Second</Menu.Item>
            <Menu.Item>Third</Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Menu.Root>
    );

  it("announces itself as a menu", () => {
    renderMenu();

    expect(screen.getByRole("button", { name: "Actions" })).toHaveAttribute(
      "aria-haspopup",
      "menu"
    );
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("focuses the first item on open and supports arrow navigation", () => {
    renderMenu();

    const first = screen.getByRole("menuitem", { name: "First" });
    const second = screen.getByRole("menuitem", { name: "Second" });
    const third = screen.getByRole("menuitem", { name: "Third" });

    expect(first).toHaveFocus();

    fireEvent.keyDown(screen.getByRole("menu"), { key: "ArrowDown" });
    expect(second).toHaveFocus();

    fireEvent.keyDown(screen.getByRole("menu"), { key: "End" });
    expect(third).toHaveFocus();

    fireEvent.keyDown(screen.getByRole("menu"), { key: "Home" });
    expect(first).toHaveFocus();

    fireEvent.keyDown(screen.getByRole("menu"), { key: "ArrowUp" });
    expect(third).toHaveFocus();
  });
});
