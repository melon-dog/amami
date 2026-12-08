import { nanoid } from "@reduxjs/toolkit";
import { useTopLayerElement } from "@amami/components";
import { type ReactNode, useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

type ToastStatus = "success" | "error" | "warning" | "info" | "loading";

type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ToastOptions = {
  action?: ToastAction;
  closable?: boolean;
  description?: ReactNode;
  duration?: number;
  id?: string;
  title?: ReactNode;
  type?: ToastStatus;
  [key: string]: unknown;
};

type ToastItem = ToastOptions & {
  id: string;
  type: ToastStatus;
};

let toasts: ToastItem[] = [];
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

const emit = () => listeners.forEach(listener => listener());

const clearTimer = (id: string) => {
  const timer = timers.get(id);

  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
};

const scheduleDismiss = (toast: ToastItem) => {
  clearTimer(toast.id);

  if (toast.duration === Infinity || toast.type === "loading") {
    return;
  }

  const timer = setTimeout(() => toaster.dismiss(toast.id), toast.duration ?? 5000);
  timers.set(toast.id, timer);
};

const remove = (id: string) => {
  clearTimer(id);
  toasts = toasts.filter(toast => toast.id !== id);
  emit();
};

export const toaster = {
  create(options: ToastOptions) {
    const toast: ToastItem = {
      ...options,
      id: options.id ?? nanoid(),
      type: options.type ?? "info",
    };

    toasts = [...toasts.filter(item => item.id !== toast.id), toast];
    scheduleDismiss(toast);
    emit();

    return toast.id;
  },

  update(id: string, options: ToastOptions) {
    const existing = toasts.find(toast => toast.id === id);

    if (!existing) {
      return this.create({ ...options, id });
    }

    const toast: ToastItem = { ...existing, ...options, id, type: options.type ?? existing.type };
    toasts = toasts.map(item => (item.id === id ? toast : item));
    scheduleDismiss(toast);
    emit();

    return id;
  },

  dismiss(id?: string) {
    if (id) {
      remove(id);
      return;
    }

    toasts.forEach(toast => clearTimer(toast.id));
    toasts = [];
    emit();
  },

  isVisible(id: string) {
    return toasts.some(toast => toast.id === id);
  },
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => listeners.delete(listener);
};

const getSnapshot = () => toasts;

const statusClasses: Record<ToastStatus, string> = {
  success: "bg-green-light text-black",
  error: "bg-orange-light text-black",
  warning: "bg-orange text-white",
  info: "bg-white text-black",
  loading: "bg-gray-700 text-white",
};

export const Toaster = () => {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const portalTarget = useTopLayerElement();
  const popoverRef = useRef<HTMLDivElement>(null);
  const openedPopover = useRef<HTMLDivElement | null>(null);

  // Dialogs render in the browser's top layer, above regular z-index content.
  // A manual popover keeps toasts visible, and portaling into the topmost
  // dialog keeps them interactive instead of inert.
  useEffect(() => {
    const popover = popoverRef.current;

    if (!popover || typeof popover.showPopover !== "function") {
      return;
    }

    if (items.length > 0) {
      if (openedPopover.current === popover) {
        return;
      }

      try {
        popover.showPopover();
        openedPopover.current = popover;
      } catch {
        // The popover can already be open when effects are replayed.
        openedPopover.current = popover.matches(":popover-open") ? popover : null;
      }
      return;
    }

    const opened = openedPopover.current;

    if (!opened) {
      return;
    }

    openedPopover.current = null;

    if (opened.isConnected) {
      try {
        opened.hidePopover();
      } catch {
        // The popover may have already been removed from the top layer.
      }
    }
  }, [items.length, portalTarget]);

  return createPortal(
    <div
      ref={popoverRef}
      popover="manual"
      className="
        pointer-events-none fixed inset-auto inset-e-4 inset-be-4 z-100 m-0
        overflow-visible border-0 bg-transparent p-0
        inline-[min(24rem,calc(100vw-2rem))]
      "
    >
      <div className="pointer-events-auto flex flex-col gap-2">
        {items.map(toast => (
          <div
            key={toast.id}
            role="status"
            className={`
              flex items-start gap-3 rounded-lg px-4 py-3 shadow-lg
              ${statusClasses[toast.type]}
            `}
          >
            {toast.type === "loading" && (
              <span
                aria-hidden="true"
                className="
                  mbs-0.5 shrink-0 animate-spin rounded-full border-2
                  border-current border-bs-transparent block-4 inline-4
                "
              />
            )}
            <div className="flex-1 min-inline-0">
              {toast.title && <div className="text-sm font-semibold">{toast.title}</div>}
              {toast.description && <div className="text-sm">{toast.description}</div>}
            </div>
            {toast.action && (
              <button
                onClick={toast.action.onClick}
                type="button"
                className="shrink-0 text-sm font-semibold underline"
              >
                {toast.action.label}
              </button>
            )}
            {toast.closable && (
              <button
                aria-label="Close"

                onClick={() => toaster.dismiss(toast.id)}
                type="button"
                className="
                  shrink-0 rounded-sm p-0.5
                  hover:bg-black/10
                "
              >
                <svg aria-hidden="true" viewBox="0 0 12 12" className="
                  fill-none block-3 inline-3
                ">
                  <path
                    d="M1 1L11 11M11 1L1 11"

                    strokeLinecap="round"
                    strokeWidth="1.5"
                    className="stroke-current"
                  />
                </svg>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>,
    portalTarget ?? document.body
  );
};
