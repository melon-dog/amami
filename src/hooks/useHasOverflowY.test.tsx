import { act, render, screen } from "../mocks/testUtils";
import { useHasOverflowY } from "./useHasOverflowY";

const Probe = ({ revision }: { revision?: unknown }) => {
  const { hasOverflow, setNode } = useHasOverflowY<HTMLDivElement>(revision);

  return <div data-overflow={hasOverflow} data-testid="probe" ref={setNode} />;
};

const setHeight = (
  node: HTMLElement,
  scrollHeight: number,
  clientHeight: number
) => {
  Object.defineProperty(node, "scrollHeight", {
    configurable: true,
    value: scrollHeight,
  });
  Object.defineProperty(node, "clientHeight", {
    configurable: true,
    value: clientHeight,
  });
};

describe("useHasOverflowY", () => {
  let callbacks: ResizeObserverCallback[];

  beforeEach(() => {
    callbacks = [];
    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        callbacks.push(callback);
      }
      disconnect() {}
      observe() {}
      unobserve() {}
    }
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const triggerObserver = () =>
    act(() =>
      callbacks.forEach(callback => callback([], {} as ResizeObserver))
    );

  it("tracks whether the element overflows vertically", () => {
    render(<Probe />);
    const node = screen.getByTestId("probe");
    expect(node).toHaveAttribute("data-overflow", "false");

    setHeight(node, 200, 100);
    triggerObserver();
    expect(node).toHaveAttribute("data-overflow", "true");

    setHeight(node, 50, 100);
    triggerObserver();
    expect(node).toHaveAttribute("data-overflow", "false");
  });

  it("rechecks when the revision changes", () => {
    const { rerender } = render(<Probe revision={0} />);
    const node = screen.getByTestId("probe");

    setHeight(node, 200, 100);
    rerender(<Probe revision={1} />);

    expect(node).toHaveAttribute("data-overflow", "true");
  });
});
