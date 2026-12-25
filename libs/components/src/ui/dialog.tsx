import {
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { hasOpenPopover } from "./popover";
import { CloseButton, PortalContainerContext } from "./primitives";
import { getTopLayerElement, registerTopLayerElement } from "./top-layer";
import { cn, isMotionEnabled } from "./utils";

type DisclosureVariant = "dialog" | "drawer";

export type DialogSize = "sm" | "md" | "lg" | "xl" | "full";

/** Standard size for modals which only ask for the wallet password. */
export const PASSWORD_MODAL_SIZE: DialogSize = "md";

const DIALOG_EXIT_DURATION = 140;
const DIALOG_RESIZE_DURATION = 200;
const DRAWER_EXIT_DURATION = 180;

const DIALOG_SIZE_CLASSES: Record<DialogSize, string> = {
  sm: "max-inline-130",
  md: "max-inline-160",
  lg: "max-inline-208",
  xl: "max-inline-256",
  full: "max-inline-[calc(100dvw-2rem)]",
};

export type DialogRootProps = {
  "aria-describedby"?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  children?: ReactNode;
  className?: string;
  closeOnEscape?: boolean;
  closeOnInteractOutside?: boolean;
  modal?: boolean;
  onExitComplete?: () => void;
  onOpenChange?: (details: { open: boolean }) => void;
  open?: boolean;
  preventScroll?: boolean;
  size?: DialogSize;
  variant?: DisclosureVariant;
};

type DialogContextValue = {
  close: () => void;
  closeBlocked: boolean;
  closeOnInteractOutside: boolean;
  isClosing: boolean;
  open: boolean;
  size: DialogSize;
  setCloseBlocked: (blocked: boolean) => void;
  variant: DisclosureVariant;
};

const DialogContext = createContext<DialogContextValue | undefined>(undefined);

const fallbackDialogContext: DialogContextValue = {
  close: () => { },
  closeBlocked: false,
  closeOnInteractOutside: true,
  isClosing: false,
  open: false,
  size: "md",
  setCloseBlocked: () => { },
  variant: "dialog",
};

const useDialogContext = () => useContext(DialogContext) ?? fallbackDialogContext;

/**
 * Blocks or unblocks closing the surrounding dialog.
 *
 * Use it while an action that cannot be cancelled safely (for example, signing
 * and submitting an operation) is in progress.
 */
export const useDialogCloseGuard = () => useDialogContext().setCloseBlocked;

/**
 * Returns whether closing the surrounding dialog is currently blocked.
 */
export const useDialogCloseBlocked = () => useDialogContext().closeBlocked;

export const DialogRoot = forwardRef<HTMLDialogElement, DialogRootProps>(function DialogRoot(
  {
    "aria-describedby": ariaDescribedBy,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    children,
    className,
    closeOnEscape = true,
    closeOnInteractOutside = true,
    modal = true,
    onExitComplete,
    onOpenChange,
    open = false,
    preventScroll = false,
    size = "md",
    variant = "dialog",
  },
  ref
) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeTimeoutRef = useRef<number | undefined>(undefined);
  const closeRequestedRef = useRef(false);
  const onExitCompleteRef = useRef(onExitComplete);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null);
  const [isMounted, setIsMounted] = useState(open);
  const [closeBlocked, setCloseBlocked] = useState(false);

  const isClosing = isMounted && !open;
  const shouldRender = open || isMounted;

  useLayoutEffect(() => {
    onExitCompleteRef.current = onExitComplete;
  }, [onExitComplete]);

  useEffect(() => {
    if (!open) {
      setCloseBlocked(false);
    }
  }, [open]);

  const setRefs = (node: HTMLDialogElement | null) => {
    dialogRef.current = node;

    if (typeof ref === "function") {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  // Keep the dialog mounted while its exit animation runs, then close it.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open) {
      if (closeTimeoutRef.current !== undefined) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = undefined;
      }

      setIsMounted(true);

      if (!dialog.open) {
        previouslyFocusedRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;

        if (modal === false) {
          dialog.show();
        } else {
          dialog.showModal();
        }

        // Native showModal focuses the dialog (or its autofocus descendant) in
        // real browsers; polyfilled environments may leave focus outside.
        if (!dialog.contains(document.activeElement)) {
          const autofocus = dialog.querySelector<HTMLElement>("[autofocus]");
          (autofocus ?? dialog).focus();
        } else if (variant === "drawer") {
          dialog.focus();
        }
      }

      return;
    }

    if (!isMounted) {
      return;
    }

    if (!dialog.open) {
      setIsMounted(false);
      onExitCompleteRef.current?.();
      return;
    }

    const exitDuration = isMotionEnabled()
      ? variant === "drawer"
        ? DRAWER_EXIT_DURATION
        : DIALOG_EXIT_DURATION
      : 0;

    const restoreFocus = () => {
      const previous = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;

      if (previous?.isConnected && !dialog.contains(previous)) {
        previous.focus();
      }
    };

    const finishClose = () => {
      closeTimeoutRef.current = undefined;

      if (dialog.open) {
        dialog.close();
      }

      setIsMounted(false);
      restoreFocus();
      onExitCompleteRef.current?.();
    };

    if (exitDuration === 0) {
      finishClose();
      return;
    }

    closeTimeoutRef.current = window.setTimeout(finishClose, exitDuration);

    return () => {
      if (closeTimeoutRef.current !== undefined) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = undefined;
      }
    };
  }, [isMounted, modal, open, variant]);

  useEffect(() => {
    if (!open || modal === false) {
      return;
    }

    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    return registerTopLayerElement(dialog);
  }, [modal, open]);

  useEffect(() => {
    if (!shouldRender || preventScroll === false) {
      return;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [preventScroll, shouldRender]);

  const requestClose = useCallback(() => {
    if (!open || closeBlocked || closeRequestedRef.current) {
      return;
    }

    // The native cancel may follow the keydown fallback below; close only once.
    closeRequestedRef.current = true;
    queueMicrotask(() => {
      closeRequestedRef.current = false;
    });

    if (onOpenChange) {
      onOpenChange({ open: false });
      return;
    }

    const dialog = dialogRef.current;

    if (dialog?.open) {
      dialog.close();
    }
  }, [closeBlocked, onOpenChange, open]);

  const handleClose = () => {
    setIsMounted(false);

    const previous = previouslyFocusedRef.current;
    previouslyFocusedRef.current = null;

    if (previous?.isConnected && !dialogRef.current?.contains(previous)) {
      previous.focus();
    }

    if (open) {
      onOpenChange?.({ open: false });
    }
  };

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();

    if (closeOnEscape) {
      requestClose();
    }
  };

  // Backdrop clicks fall on the dialog element itself or on its positioner.
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget && closeOnInteractOutside) {
      requestClose();
    }
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape" && closeOnEscape && !event.defaultPrevented) {
      event.preventDefault();
      requestClose();
    }
  };

  // The browser only emits `cancel` while focus is inside the dialog. Some
  // views leave focus on the page behind it, so handle Escape here as well.
  useEffect(() => {
    if (!open || !closeOnEscape || modal === false) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const dialog = dialogRef.current;

      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        hasOpenPopover() ||
        !dialog?.open ||
        getTopLayerElement() !== dialog
      ) {
        return;
      }

      event.preventDefault();
      requestClose();
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeOnEscape, modal, open, requestClose]);

  // Give the native dialog an accessible name from its heading when the caller
  // does not provide one. The observer keeps it in sync across wizard steps.
  useLayoutEffect(() => {
    if (!open || ariaLabel || ariaLabelledBy) {
      return;
    }

    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const syncTitle = () => {
      const heading = dialog.querySelector<HTMLElement>("h1, h2, h3, [role='heading']");

      if (!heading) {
        dialog.removeAttribute("aria-labelledby");
        return;
      }

      if (!heading.id) {
        heading.id = `${titleId}-title`;
      }

      if (dialog.getAttribute("aria-labelledby") !== heading.id) {
        dialog.setAttribute("aria-labelledby", heading.id);
      }
    };

    syncTitle();

    const observer = new MutationObserver(syncTitle);
    observer.observe(dialog, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [ariaLabel, ariaLabelledBy, open, portalContainer, titleId]);

  return (
    <dialog
      className={cn(
        `
          fixed z-50 overflow-visible bg-transparent p-0
          focus:outline-none
        `,
        variant === "drawer"
          ? `
            inset-y-0 inset-e-0 m-0 block-full inline-full max-block-none
            max-inline-none
          `
          : `
            inset-0 m-auto block-fit inline-full max-block-[calc(100dvh-2rem)]
            max-inline-[calc(100dvw-2rem)]
          `,
        className
      )}
      aria-describedby={ariaDescribedBy}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-modal={modal || undefined}
      data-state={isClosing ? "closing" : open ? "open" : "closed"}
      data-variant={variant}
      onCancel={handleCancel}
      onClick={handleClick}
      onClose={handleClose}
      onKeyDown={handleDialogKeyDown}
      ref={setRefs}
      tabIndex={-1}
    >
      <div className="contents" ref={setPortalContainer} />
      <PortalContainerContext.Provider value={portalContainer}>
        {shouldRender ? (
          <DialogContext.Provider
            value={{
              close: requestClose,
              closeBlocked,
              closeOnInteractOutside,
              isClosing,
              open,
              size,
              setCloseBlocked,
              variant,
            }}
          >
            {children}
          </DialogContext.Provider>
        ) : null}
      </PortalContainerContext.Provider>
    </dialog>
  );
});

const Backdrop = () => null;

const DialogPositioner = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(
  function DialogPositioner({ className, onClick, ...props }, ref) {
    const { close, closeOnInteractOutside } = useDialogContext();

    return (
      <div
        className={cn(`
          flex items-center justify-center overflow-y-auto overscroll-contain
          p-4 block-full inline-full
        `, className)}
        onClick={event => {
          onClick?.(event);

          if (closeOnInteractOutside && event.target === event.currentTarget) {
            close();
          }
        }}
        ref={ref}
        role="presentation"
        {...props}
      />
    );
  }
);

type DialogContentProps = ComponentPropsWithoutRef<"div"> & {
  size?: DialogSize;
};

const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(
  function DialogContent({ className, size: sizeOverride, ...props }, ref) {
    const dialogContext = useContext(DialogContext);
    const isClosing = dialogContext?.isClosing ?? false;
    const size = sizeOverride ?? dialogContext?.size ?? "md";
    const contentRef = useRef<HTMLDivElement>(null);
    const setContentRef = useCallback(
      (node: HTMLDivElement | null) => {
        contentRef.current = node;

        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    useLayoutEffect(() => {
      const content = contentRef.current;

      if (
        !content ||
        typeof ResizeObserver === "undefined" ||
        typeof content.animate !== "function"
      ) {
        return;
      }

      let previousSize: { width: number; height: number } | undefined;
      let activeAnimation: Animation | undefined;
      let previousOverflowY: string | undefined;
      const awaitedAnimations = new WeakSet<Animation>();

      const hideOverflowY = () => {
        if (previousOverflowY === undefined) {
          previousOverflowY = content.style.overflowY;
        }

        content.style.overflowY = "hidden";
      };

      const restoreOverflowY = () => {
        if (previousOverflowY === undefined) {
          return;
        }

        content.style.overflowY = previousOverflowY;
        previousOverflowY = undefined;
      };

      const getRunningChildAnimations = () =>
        typeof content.getAnimations === "function"
          ? content
            .getAnimations({ subtree: true })
            .filter(
              animation =>
                animation !== activeAnimation && animation.playState === "running"
            )
          : [];

      const restoreOverflowIfSettled = () => {
        if (activeAnimation || getRunningChildAnimations().length > 0) {
          return;
        }

        restoreOverflowY();
      };

      const resizeObserver = new ResizeObserver(() => {
        const { width, height } = content.getBoundingClientRect();

        if (previousSize === undefined) {
          previousSize = { width, height };
          return;
        }

        if (activeAnimation) {
          return;
        }

        const previous = previousSize;
        previousSize = { width, height };

        if (
          !isMotionEnabled() ||
          (previous.width === width && previous.height === height)
        ) {
          return;
        }

        // Let child transitions (e.g. accordions) drive the size change;
        // competing height animations would snap when the child finishes.
        const childAnimations = getRunningChildAnimations();
        if (childAnimations.length > 0) {
          hideOverflowY();

          for (const childAnimation of childAnimations) {
            if (awaitedAnimations.has(childAnimation)) {
              continue;
            }

            awaitedAnimations.add(childAnimation);
            void childAnimation.finished
              .catch(() => undefined)
              .then(() => {
                if (
                  activeAnimation ||
                  getRunningChildAnimations().length > 0
                ) {
                  return;
                }

                // The child animation already moved the dialog to its final
                // size; don't animate the residual ResizeObserver delta.
                const finalRect = content.getBoundingClientRect();
                previousSize = { width: finalRect.width, height: finalRect.height };
                restoreOverflowY();
              });
          }

          return;
        }

        hideOverflowY();

        const animation = content.animate(
          [
            { width: `${previous.width}px`, height: `${previous.height}px` },
            { width: `${width}px`, height: `${height}px` },
          ],
          { duration: DIALOG_RESIZE_DURATION, easing: "ease-out" }
        );
        activeAnimation = animation;
        animation.onfinish = () => {
          if (activeAnimation !== animation) {
            return;
          }

          activeAnimation = undefined;
          const finalRect = content.getBoundingClientRect();
          previousSize = { width: finalRect.width, height: finalRect.height };
          restoreOverflowIfSettled();
        };
        animation.oncancel = () => {
          if (activeAnimation === animation) {
            activeAnimation = undefined;
          }

          restoreOverflowIfSettled();
        };
      });

      resizeObserver.observe(content);

      return () => {
        resizeObserver.disconnect();
        activeAnimation?.cancel();
        restoreOverflowY();
      };
    }, []);

    return (
      <div
        className={cn(
          `
            relative overflow-y-auto overscroll-contain rounded-xl border
            border-border bg-surface px-6 pbs-12 pbe-6 shadow-xl inline-full
            max-block-[calc(100dvh-2rem)]
            sm:px-8 sm:pbs-12 sm:pbe-8
            lg:px-10 lg:pbs-12 lg:pbe-10
          `,
          DIALOG_SIZE_CLASSES[size],
          isClosing ? "motion-safe:animate-dialog-out" : `animate-dialog-in`,
          className
        )}
        data-size={size}
        ref={setContentRef}
        role={dialogContext ? undefined : "dialog"}
        {...props}
      />
    );
  }
);

const DialogHeader = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(
  function DialogHeader({ className, ...props }, ref) {
    return <div className={cn("p-0 text-xl font-semibold", className)} ref={ref} {...props} />;
  }
);

const DialogBody = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(function DialogBody(
  { className, ...props },
  ref
) {
  return <div className={cn("p-0", className)} ref={ref} {...props} />;
});

const DialogFooter = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(
  function DialogFooter({ className, ...props }, ref) {
    return <div className={cn("pbs-8", className)} ref={ref} {...props} />;
  }
);

const DialogCloseTrigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<"button">>(
  function DialogCloseTrigger({ className, disabled, ...props }, ref) {
    const { close, closeBlocked } = useDialogContext();

    return (
      <CloseButton
        className={cn("absolute inset-e-2.5 inset-bs-2.5 block-8 inline-8", className)}
        disabled={closeBlocked || disabled}
        onClick={close}
        ref={ref}
        {...props}
      />
    );
  }
);

export const Dialog = {
  Root: DialogRoot,
  Backdrop,
  Positioner: DialogPositioner,
  Content: DialogContent,
  Header: DialogHeader,
  Body: DialogBody,
  Footer: DialogFooter,
  CloseTrigger: DialogCloseTrigger,
};

const DrawerPositioner = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(
  function DrawerPositioner({ className, onClick, ...props }, ref) {
    const { close, closeOnInteractOutside } = useDialogContext();

    return (
      <div
        className={cn("flex justify-end block-full", className)}
        ref={ref}
        onClick={event => {
          onClick?.(event);

          if (closeOnInteractOutside && event.target === event.currentTarget) {
            close();
          }
        }}
        role="presentation"
        {...props}
      />
    );
  }
);

const DrawerContent = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(
  function DrawerContent({ className, ...props }, ref) {
    const dialogContext = useContext(DialogContext);
    const isClosing = dialogContext?.isClosing ?? false;

    return (
      <div
        className={cn(
          `
            flex flex-col border-s border-border bg-surface block-full
            inline-full max-inline-148.5
          `,
          isClosing ? "motion-safe:animate-drawer-out" : `animate-drawer-in`,
          className
        )}
        ref={ref}
        role={dialogContext ? undefined : "dialog"}
        {...props}
      />
    );
  }
);

const DrawerBody = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(function DrawerBody(
  { className, ...props },
  ref
) {
  return (
    <div
      className={cn(
        `
          flex-1 overflow-auto
          p-[calc(18px+var(--title-bar-height))_30px_30px_30px]
        `,
        className
      )}
      ref={ref}
      {...props}
    />
  );
});

export const Drawer = {
  Root: (props: DialogRootProps) => <DialogRoot variant="drawer" {...props} />,
  Backdrop,
  Positioner: DrawerPositioner,
  Content: DrawerContent,
  Body: DrawerBody,
};
