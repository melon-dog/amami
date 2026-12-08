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
});
