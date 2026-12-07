// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import "./zodConfig";

import "@testing-library/jest-dom/vitest";

import { mockToast } from "@amami/state";
import { mockLocalStorage } from "@amami/test-utils";
import { setupVitestCanvasMock } from "vitest-canvas-mock";

// TODO: enable it back when fixed Warning: The current testing environment is not configured to support act(...)
// failOnConsole();

vi.setSystemTime(new Date("2023-03-27T14:15:09.760Z"));

const mockIntersectionObserver = class MockIntersectionObserver {
  callback: ReturnType<typeof vi.fn>;
  options: ReturnType<typeof vi.fn>;
  observe: ReturnType<typeof vi.fn>;
  unobserve: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;

  constructor(callback: ReturnType<typeof vi.fn>, options: ReturnType<typeof vi.fn>) {
    this.callback = callback;
    this.options = options;
    this.observe = vi.fn();
    this.unobserve = vi.fn();
    this.disconnect = vi.fn();
  }
};

vi.mock("./env", async () => ({ IS_DEV: false }));

Object.defineProperties(global, {
  scrollTo: { value: vi.fn(), writable: true },
  fetch: { value: vi.fn(), writable: true },
});

Object.defineProperties(HTMLElement.prototype, {
  scrollTo: { value: vi.fn(), writable: true, configurable: true },
});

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

// jsdom does not implement PointerEvent, used by press interactions.
if (!("PointerEvent" in globalThis)) {
  class MockPointerEvent extends MouseEvent {
    pointerId: number;

    constructor(type: string, params: PointerEventInit = {}) {
      super(type, params);
      this.pointerId = params.pointerId ?? 0;
    }
  }

  Object.defineProperty(globalThis, "PointerEvent", {
    value: MockPointerEvent,
    writable: true,
    configurable: true,
  });
}

if (!("setPointerCapture" in Element.prototype)) {
  Object.defineProperties(Element.prototype, {
    setPointerCapture: { value: vi.fn(), writable: true, configurable: true },
    releasePointerCapture: { value: vi.fn(), writable: true, configurable: true },
    hasPointerCapture: { value: vi.fn(() => false), writable: true, configurable: true },
  });
}

beforeEach(() => {
  // Add missing browser APIs
  Object.defineProperties(global, {
    IntersectionObserver: { value: mockIntersectionObserver, writable: true, configurable: true },

    // taken from https://jestjs.io/docs/manual-mocks#mocking-methods-which-are-not-implemented-in-jsdom
    matchMedia: {
      value: vi.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(), // deprecated
        removeListener: vi.fn(), // deprecated
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
      writable: true,
    },
  });

  // Hack for testing HashRouter: clears URL between tests.
  window.location.hash = "";

  mockLocalStorage();

  setupVitestCanvasMock();
});

vi.mock("./hooks/useToast", async () => ({
  useToast: () => mockToast,
}));

vi.mock("./components/ui/toaster", async () => ({
  Toaster: () => null,
  toaster: {
    create: vi.fn(),
    update: vi.fn(),
    dismiss: vi.fn(),
    isVisible: vi.fn(() => false),
  },
}));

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

// TODO: fix act warnings
const originalError = console.error;
vi.spyOn(console, "error").mockImplementation((...args) => {
  // suppress act warnings temporarily
  if (args[0].includes("Warning: An update to %s inside a test was not wrapped in act")) {
    return;
  }
  originalError(...args);
});

vi.mock("@walletconnect/core", async () => ({
  Core: vi.fn().mockImplementation(config => ({
    projectId: config.projectId,
  })),
}));
vi.mock("@reown/walletkit", async () => ({
  WalletKit: vi.fn(),
}));
vi.mock("@walletconnect/utils", async () => ({
  WalletConnect: vi.fn(),
}));
