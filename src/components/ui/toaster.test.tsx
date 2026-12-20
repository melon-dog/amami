import { registerTopLayerElement } from "@amami/components";
import { act, render, screen, waitFor } from "@testing-library/react";

import type * as ToasterModule from "./toaster";

const { Toaster, toaster } = await vi.importActual<typeof ToasterModule>("./toaster");

const showPopover = vi.fn();
const hidePopover = vi.fn();

beforeAll(() => {
  Object.defineProperties(HTMLElement.prototype, {
    hidePopover: { configurable: true, value: hidePopover, writable: true },
    showPopover: { configurable: true, value: showPopover, writable: true },
  });
});

beforeEach(() => {
  showPopover.mockClear();
  hidePopover.mockClear();
  act(() => toaster.dismiss());
});

afterEach(() => {
  act(() => toaster.dismiss());
  delete document.documentElement.dataset.motion;
  vi.useRealTimers();
});

describe("<Toaster />", () => {
  it("portals the toast container into the top-layer element", async () => {
    const topLayer = document.createElement("div");
    document.body.appendChild(topLayer);
    const unregister = registerTopLayerElement(topLayer);

    render(<Toaster />);

    act(() => {
      toaster.create({ duration: Infinity, title: "Test toast" });
    });

    await waitFor(() => expect(showPopover).toHaveBeenCalledTimes(1));
    expect(screen.getByText("Test toast")).toBeInTheDocument();
    expect(topLayer.querySelector("[popover='manual']")).toBeInTheDocument();

    act(() => {
      toaster.dismiss();
    });
    act(() => {
      unregister();
    });
    topLayer.remove();
  });

  it("hides the top-layer container when there are no toasts", async () => {
    render(<Toaster />);

    act(() => {
      toaster.create({ duration: Infinity, title: "Test toast" });
    });
    await waitFor(() => expect(showPopover).toHaveBeenCalledTimes(1));

    act(() => {
      toaster.dismiss();
    });

    await waitFor(() => expect(hidePopover).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("Test toast")).not.toBeInTheDocument();
  });

  it("animates a new toast in", () => {
    render(<Toaster />);

    act(() => {
      toaster.create({ duration: Infinity, title: "Entering toast" });
    });

    expect(screen.getByText("Entering toast").closest("[role='status']")).toHaveClass(
      "animate-toast-in"
    );
  });

  it("does not replay the entrance animation when the portal target changes", () => {
    vi.useFakeTimers();
    render(<Toaster />);

    act(() => {
      toaster.create({ duration: Infinity, title: "Settled toast" });
    });

    act(() => vi.advanceTimersByTime(200));

    const getCard = () => screen.getByText("Settled toast").closest("[role='status']");

    expect(getCard()).not.toHaveClass("animate-toast-in");
    expect(getCard()?.parentElement).toHaveClass("overflow-visible");

    const topLayer = document.createElement("div");
    document.body.appendChild(topLayer);

    let unregister: (() => void) | undefined;

    act(() => {
      unregister = registerTopLayerElement(topLayer);
    });

    expect(getCard()).not.toHaveClass("animate-toast-in");
    expect(getCard()?.parentElement?.parentElement).not.toHaveClass("animate-toast-slot-in");

    act(() => unregister?.());
    topLayer.remove();
  });

  it("keeps a dismissed toast mounted while it animates out", () => {
    vi.useFakeTimers();
    document.documentElement.dataset.motion = "full";
    render(<Toaster />);

    act(() => {
      toaster.create({ duration: Infinity, title: "Leaving toast" });
    });

    act(() => toaster.dismiss());

    expect(screen.getByText("Leaving toast")).toBeInTheDocument();
    expect(screen.getByText("Leaving toast").closest("[role='status']")).toHaveClass(
      "motion-safe:animate-toast-out"
    );
    expect(screen.getByText("Leaving toast").closest("[role='status']")?.parentElement).toHaveClass(
      "overflow-hidden"
    );

    act(() => vi.runAllTimers());

    expect(screen.queryByText("Leaving toast")).not.toBeInTheDocument();
  });

  it("keeps a toast with a null duration until it is dismissed", () => {
    vi.useFakeTimers();
    render(<Toaster />);

    act(() => {
      toaster.create({ duration: null, title: "Sticky toast" });
    });

    act(() => vi.advanceTimersByTime(60_000));

    expect(screen.getByText("Sticky toast")).toBeInTheDocument();

    act(() => toaster.dismiss());

    expect(screen.queryByText("Sticky toast")).not.toBeInTheDocument();
  });
});
