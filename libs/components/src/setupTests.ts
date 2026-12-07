import "@testing-library/jest-dom/vitest";

if (!("fetch" in globalThis)) {
  Object.defineProperty(globalThis, "fetch", { value: vi.fn(), writable: true });
}

if (!("ResizeObserver" in globalThis)) {
  class MockResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
  }

  Object.defineProperty(globalThis, "ResizeObserver", {
    value: MockResizeObserver,
    writable: true,
    configurable: true,
  });
}

const writeText = vi.fn();

Object.assign(navigator, {
  clipboard: {
    writeText,
  },
});

vi.mock("@walletconnect/core", () => ({
  Core: vi.fn().mockImplementation(config => ({
    projectId: config.projectId,
  })),
}));
vi.mock("@reown/walletkit", () => ({
  WalletKit: vi.fn(),
}));
vi.mock("@walletconnect/utils", () => ({
  WalletConnect: vi.fn(),
}));

// jsdom does not implement the native <dialog> methods.
if (!("showModal" in HTMLDialogElement.prototype)) {
  Object.defineProperties(HTMLDialogElement.prototype, {
    show: {
      value: function show(this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
      writable: true,
    },
    showModal: {
      value: function showModal(this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
      writable: true,
    },
    close: {
      value: function close(this: HTMLDialogElement) {
        this.removeAttribute("open");
        this.dispatchEvent(new Event("close"));
      },
      writable: true,
    },
  });
}
