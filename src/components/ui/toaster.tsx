import { nanoid } from "@reduxjs/toolkit";
import {
  Button,
  cn,
  isMotionEnabled,
  useTopLayerElement,
} from "@amami/components";
import { type ReactNode, useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import {
  CheckmarkIcon,
  CrossedCircleIcon,
  NoticeIcon,
  WarningIcon,
  XMarkIcon,
} from "../../assets/icons";

type ToastStatus = "success" | "error" | "warning" | "info" | "loading";

type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ToastOptions = {
  action?: ToastAction;
  closable?: boolean;
  description?: ReactNode;
  duration?: number | null;
  id?: string;
  title?: ReactNode;
  type?: ToastStatus;
  [key: string]: unknown;
};

type ToastItem = ToastOptions & {
  entered?: boolean;
  exiting?: boolean;
  id: string;
  type: ToastStatus;
};

/** Must match the toast exit animations in `src/index.css`. */
const TOAST_EXIT_DURATION = 160;

/** Must match the toast entrance animations in `src/index.css`. */
const TOAST_ENTER_DURATION = 200;

/** Auto-dismiss delay when the caller does not set one. */
const DEFAULT_TOAST_DURATION = 8000;

let toasts: ToastItem[] = [];
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const exitTimers = new Map<string, ReturnType<typeof setTimeout>>();
const enterTimers = new Map<string, ReturnType<typeof setTimeout>>();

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

  // `null` and `Infinity` keep the toast until the user closes it.
  if (toast.duration === Infinity || toast.duration === null || toast.type === "loading") {
    return;
  }

  const timer = setTimeout(() => toaster.dismiss(toast.id), toast.duration ?? DEFAULT_TOAST_DURATION);
  timers.set(toast.id, timer);
};

const clearEnterTimer = (id: string) => {
  const timer = enterTimers.get(id);

  if (timer) {
    clearTimeout(timer);
    enterTimers.delete(id);
  }
};

/**
 * Marks the toast as entered once its entrance animation is over. The portal
 * target changes when dialogs open or close, which remounts the toast subtree;
 * without this flag the entrance animation would replay on every remount.
 */
const scheduleEntered = (id: string) => {
  enterTimers.set(
    id,
    setTimeout(() => {
      enterTimers.delete(id);
      toasts = toasts.map(toast => (toast.id === id ? { ...toast, entered: true } : toast));
      emit();
    }, TOAST_ENTER_DURATION)
  );
};

const remove = (id: string) => {
  clearEnterTimer(id);
  clearTimer(id);
  const exitTimer = exitTimers.get(id);

  if (exitTimer) {
    clearTimeout(exitTimer);
    exitTimers.delete(id);
  }

  toasts = toasts.filter(toast => toast.id !== id);
  emit();
};

const startExit = (id: string) => {
  const toast = toasts.find(item => item.id === id);

  if (!toast || toast.exiting) {
    return;
  }

  clearTimer(id);

  if (!isMotionEnabled()) {
    remove(id);
    return;
  }

  toasts = toasts.map(item => (item.id === id ? { ...item, exiting: true } : item));
  exitTimers.set(
    id,
    setTimeout(() => {
      exitTimers.delete(id);
      remove(id);
    }, TOAST_EXIT_DURATION)
  );
  emit();
};

export const toaster = {
  create(options: ToastOptions) {
    const toast: ToastItem = {
      ...options,
      id: options.id ?? nanoid(),
      type: options.type ?? "info",
    };

    // Re-creating a toast that is leaving brings it back instead of duplicating it.
    const exitTimer = exitTimers.get(toast.id);

    if (exitTimer) {
      clearTimeout(exitTimer);
      exitTimers.delete(toast.id);
    }

    clearEnterTimer(toast.id);

    toasts = [...toasts.filter(item => item.id !== toast.id), toast];
    scheduleDismiss(toast);
    scheduleEntered(toast.id);
    emit();

    return toast.id;
  },

  update(id: string, options: ToastOptions) {
    const existing = toasts.find(toast => toast.id === id);

    if (!existing) {
      return this.create({ ...options, id });
    }

    const exitTimer = exitTimers.get(id);

    if (exitTimer) {
      clearTimeout(exitTimer);
      exitTimers.delete(id);
    }

    const toast: ToastItem = {
      ...existing,
      ...options,
      exiting: false,
      id,
      type: options.type ?? existing.type,
    };
    toasts = toasts.map(item => (item.id === id ? toast : item));
    scheduleDismiss(toast);
    emit();

    return id;
  },

  dismiss(id?: string) {
    if (id) {
      startExit(id);
      return;
    }

    toasts.filter(toast => !toast.exiting).forEach(toast => startExit(toast.id));
  },

  isVisible(id: string) {
    return toasts.some(toast => toast.id === id && !toast.exiting);
  },
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => listeners.delete(listener);
};

const getSnapshot = () => toasts;

const renderStatusIcon = (type: ToastStatus) => {
  const className = "mbs-0.5 shrink-0 block-4 inline-4";

  switch (type) {
    case "success":
      return <CheckmarkIcon className={className} />;
    case "error":
      return <CrossedCircleIcon className={className} />;
    case "warning":
      return <WarningIcon className={className} />;
    case "loading":
      return (
        <span
          aria-hidden="true"
          className="
            mbs-0.5 shrink-0 animate-spin rounded-full border-2 border-current
            border-bs-transparent text-green-light block-4 inline-4
          "
        />
      );
    case "info":
      return <NoticeIcon className={className} />;
  }
};

const getToastAnimationClass = ({ entered, exiting }: ToastItem) => {
  if (exiting) {
    return "motion-safe:animate-toast-out";
  }

  return entered ? undefined : "animate-toast-in";
};

const getToastSlotAnimationClass = ({ entered, exiting }: ToastItem) => {
  if (exiting) {
    return "motion-safe:animate-toast-slot-out";
  }

  return entered ? undefined : "animate-toast-slot-in";
};

const getToastOverflowClass = ({ entered, exiting }: ToastItem) =>
  entered && !exiting ? "overflow-visible" : "overflow-hidden";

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
      <div className="pointer-events-auto flex flex-col">
        {items.map(toast => (
          <div
            key={toast.id}
            className={cn(
              "grid grid-rows-[1fr]",
              getToastSlotAnimationClass(toast)
            )}
          >
            <div
              className={cn(
                "flex flex-col min-block-0",
                toast.exiting && "justify-end",
                getToastOverflowClass(toast)
              )}
            >
              <div
                role={toast.type === "error" ? "alert" : "status"}
                className={cn(
                  `
                    mbs-2 flex items-start gap-3 rounded-lg border
                    border-gray-700 bg-gray-900/95 px-4 py-3 shadow-lg
                    backdrop-blur-xs
                  `,
                  getToastAnimationClass(toast)
                )}
              >
                {renderStatusIcon(toast.type)}
                <div className="flex-1 min-inline-0 wrap-anywhere">
                  {toast.title && (
                    <div className="text-sm font-semibold text-gray-100">{toast.title}</div>
                  )}
                  {toast.description && (
                    <div className="text-xs text-gray-400">{toast.description}</div>
                  )}
                  {toast.action && (
                    <div className="mbs-3 flex items-center gap-2">
                      <Button onClick={toast.action.onClick} size="xs" type="button">
                        {toast.action.label}
                      </Button>
                    </div>
                  )}
                </div>
                {toast.closable && (
                  <Button
                    aria-label="Close"
                    className="shrink-0"
                    onClick={() => toaster.dismiss(toast.id)}
                    size="xs"
                    type="button"
                    variant="ghost"
                  >
                    <XMarkIcon className="block-4 inline-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>,
    portalTarget ?? document.body
  );
};
