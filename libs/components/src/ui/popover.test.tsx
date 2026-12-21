import { act, fireEvent, render, screen } from "../testUtils";

import { Tooltip } from "./popover";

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
});
