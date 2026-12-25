import {
  type Placement,
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
} from "@floating-ui/react";
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { useTopLayerElement } from "./top-layer";
import { cn, isMotionEnabled } from "./utils";

type PopoverContextValue = {
  close: () => void;
  floatingStyles: CSSProperties;
  isClosing: boolean;
  open: boolean;
  placement: string;
  setFloating: (node: HTMLElement | null) => void;
  setOpen: (open: boolean) => void;
};

const PopoverContext = createContext<PopoverContextValue | undefined>(undefined);

let openPopoverCount = 0;

/** True while a popover or menu is open, so dialogs can let it handle Escape. */
export const hasOpenPopover = () => openPopoverCount > 0;

/** Must match the popover exit animation in `src/index.css`. */
const POPOVER_EXIT_DURATION = 140;

const getPopoverAnimationClass = (context: PopoverContextValue | undefined) => {
  if (!context) {
    return undefined;
  }

  if (context.isClosing) {
    return "motion-safe:animate-popover-out";
  }

  return context.open ? "animate-popover-in" : undefined;
};

const getTooltipAnimationClass = (isClosing: boolean) =>
  isClosing ? "motion-safe:animate-popover-out" : "animate-popover-in";

type PopoverRootProps = HTMLAttributes<HTMLDivElement> & {
  autoFocus?: boolean;
  children: ReactNode;
  closeOnInteractOutside?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  open?: boolean;
  placement?: string;
  positioning?: { placement?: string };
};

const PopoverRoot = forwardRef<HTMLDivElement, PopoverRootProps>(function PopoverRoot(
  {
    autoFocus: _autoFocus,
    children,
    className,
    closeOnInteractOutside = true,
    onOpenChange,
    open: openProp,
    placement,
    positioning,
    ...props
  },
  ref
) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(openProp ?? false);
  const open = openProp ?? internalOpen;
  const resolvedPlacement = placement ?? positioning?.placement ?? "bottom-start";
  const isClosing = isMounted && !open;

  useEffect(() => {
    if (open) {
      setIsMounted(true);
      return;
    }

    if (!isMounted) {
      return;
    }

    if (!isMotionEnabled()) {
      setIsMounted(false);
      return;
    }

    const timer = setTimeout(() => setIsMounted(false), POPOVER_EXIT_DURATION);

    return () => clearTimeout(timer);
  }, [isMounted, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    openPopoverCount += 1;

    return () => {
      openPopoverCount -= 1;
    };
  }, [open]);

  const { refs, floatingStyles } = useFloating({
    open,
    placement: resolvedPlacement as Placement,
    strategy: "fixed",
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      refs.setReference(node);

      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref, refs]
  );

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (openProp === undefined) {
        setInternalOpen(nextOpen);
      }

      onOpenChange?.({ open: nextOpen });
    },
    [onOpenChange, openProp]
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const isInside =
        rootRef.current?.contains(target) || refs.floating.current?.contains(target);

      if (!isInside && closeOnInteractOutside) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [closeOnInteractOutside, open, refs.floating, setOpen]);

  return (
    <PopoverContext.Provider
      value={{
        close: () => setOpen(false),
        floatingStyles,
        isClosing,
        open,
        placement: resolvedPlacement,
        setFloating: refs.setFloating,
        setOpen,
      }}
    >
      <div className={cn("relative inline-flex", className)} ref={setRootRef} {...props}>
        {children}
      </div>
    </PopoverContext.Provider>
  );
});

type PopoverTriggerProps = HTMLAttributes<HTMLElement> & {
  asChild?: boolean;
  children: ReactElement | ReactNode;
};

const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(function PopoverTrigger(
  { asChild, children, onClick, ...props },
  ref
) {
  const context = useContext(PopoverContext);

  const handleClick = (event: ReactMouseEvent<HTMLElement>) => {
    onClick?.(event);
    context?.setOpen(!context.open);
  };

  if (asChild && isValidElement(children)) {
    const childProps = children.props as {
      onClick?: (event: ReactMouseEvent<HTMLElement>) => void;
    };

    return cloneElement(children as ReactElement<Record<string, unknown>>, {
      ...props,
      "aria-expanded": context?.open,
      "aria-haspopup": props["aria-haspopup"] ?? "dialog",
      onClick: (event: ReactMouseEvent<HTMLElement>) => {
        childProps.onClick?.(event);
        handleClick(event);
      },
    });
  }

  return (
    <button
      aria-expanded={context?.open}
      aria-haspopup={props["aria-haspopup"] ?? "dialog"}
      onClick={handleClick}
      ref={ref}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
});

const PopoverPositioner = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function PopoverPositioner({ className, style, ...props }, ref) {
    const context = useContext(PopoverContext);
    const topLayerElement = useTopLayerElement();

    if (!context || typeof document === "undefined") {
      return null;
    }

    return createPortal(
      <div
        className={cn("z-50", context.isClosing && "pointer-events-none", className)}
        data-placement={context.placement}
        data-state={context.isClosing ? "closing" : context.open ? "open" : "closed"}
        hidden={!context.open && !context.isClosing}
        ref={node => {
          context.setFloating(node);

          if (typeof ref === "function") {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        style={{ ...context.floatingStyles, ...style }}
        {...props}
      />,
      topLayerElement ?? document.body
    );
  }
);

const PopoverContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function PopoverContent({ className, ...props }, ref) {
    const context = useContext(PopoverContext);

    return (
      <div
        className={cn(
          `
            rounded-xl border border-border bg-surface-raised/95 shadow-xl
            backdrop-blur-xs inline-max max-inline-[calc(100vw-2rem)]
            min-inline-24
          `,
          getPopoverAnimationClass(context),
          className
        )}
        ref={ref}
        role="dialog"
        {...props}
      />
    );
  }
);

const PopoverBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function PopoverBody(
  { className, ...props },
  ref
) {
  return <div className={cn("p-1", className)} ref={ref} {...props} />;
});

const PopoverArrow = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function PopoverArrow({ className, ...props }, ref) {
    return (
      <div
        className={cn(
          `
            absolute inset-s-1/2 -inset-bs-1 -translate-x-1/2 rotate-45 border-s
            border-bs border-border-strong bg-surface-raised block-2 inline-2
          `,
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

export const Popover = {
  Root: PopoverRoot,
  Trigger: PopoverTrigger,
  Positioner: PopoverPositioner,
  Content: PopoverContent,
  Body: PopoverBody,
  Arrow: PopoverArrow,
};

type MenuContextValue = {
  close: () => void;
  closeOnSelect: boolean;
};

const MenuContext = createContext<MenuContextValue | undefined>(undefined);

type MenuRootProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  closeOnSelect?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  open?: boolean;
  positioning?: { placement?: string };
};

const MenuRoot = forwardRef<HTMLDivElement, MenuRootProps>(function MenuRoot(
  { children, className, closeOnSelect = true, onOpenChange, open, positioning, ...props },
  ref
) {
  return (
    <PopoverRoot
      className={className}
      closeOnInteractOutside
      onOpenChange={onOpenChange}
      open={open}
      positioning={positioning}
      ref={ref}
      {...props}
    >
      <MenuContext.Provider value={{ close: () => onOpenChange?.({ open: false }), closeOnSelect }}>
        {children}
      </MenuContext.Provider>
    </PopoverRoot>
  );
});

const MenuTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(function MenuTrigger(
  props,
  ref
) {
  return <PopoverTrigger aria-haspopup="menu" ref={ref} {...props} />;
});
const MenuPositioner = PopoverPositioner;
const MenuContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function MenuContent(
  { className, onKeyDown, ...props },
  ref
) {
  const context = useContext(PopoverContext);
  const menuRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const setRefs = (node: HTMLDivElement | null) => {
    menuRef.current = node;

    if (typeof ref === "function") {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  useEffect(() => {
    if (context?.open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      menuRef.current
        ?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')
        ?.focus();
      return;
    }

    if (menuRef.current?.contains(document.activeElement)) {
      previousFocusRef.current?.focus();
    }
    previousFocusRef.current = null;
  }, [context?.open]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);

    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      return;
    }

    event.preventDefault();
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)')
    );

    if (items.length === 0) {
      return;
    }

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex = 0;

    if (event.key === "ArrowDown") {
      nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      nextIndex =
        currentIndex === -1
          ? items.length - 1
          : (currentIndex - 1 + items.length) % items.length;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }

    items[nextIndex]?.focus();
  };

  return (
    <div
      className={cn(
        `
          rounded-xl border border-border bg-surface-raised/95 p-1 shadow-xl
          backdrop-blur-xs
        `,
        getPopoverAnimationClass(context),
        className
      )}
      onKeyDown={handleKeyDown}
      ref={setRefs}
      role="menu"
      tabIndex={-1}
      {...props}
    />
  );
});

type MenuItemProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  value?: string;
};

const MenuItem = forwardRef<HTMLButtonElement, MenuItemProps>(function MenuItem(
  { children, className, onClick, ...props },
  ref
) {
  const popover = useContext(PopoverContext);
  const menu = useContext(MenuContext);

  return (
    <button
      className={cn(
        `
          flex items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-sm
          text-text-muted inline-full
          hover:bg-surface-highlight hover:text-text
          focus-visible:outline-2 focus-visible:outline-primary
          disabled:text-text-subtle
        `,
        className
      )}
      onClick={event => {
        onClick?.(event);

        if (menu?.closeOnSelect) {
          popover?.close();
        }
      }}
      ref={ref}
      role="menuitem"
      type="button"
      {...props}
    >
      {children}
    </button>
  );
});

export const Menu = {
  Root: MenuRoot,
  Trigger: MenuTrigger,
  Positioner: MenuPositioner,
  Content: MenuContent,
  Item: MenuItem,
};

export interface TooltipProps {
  children: ReactNode;
  content: ReactNode;
  contentProps?: HTMLAttributes<HTMLDivElement> & Record<string, unknown>;
  defaultOpen?: boolean;
  disabled?: boolean;
  openDelay?: number;
  portalled?: boolean;
  positioning?: { placement?: string };
  showArrow?: boolean;
}

export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(function Tooltip(
  {
    children,
    content,
    contentProps,
    defaultOpen = false,
    disabled,
    openDelay: _openDelay,
    portalled: _portalled,
    positioning,
    showArrow: _showArrow,
  },
  ref
) {
  const [open, setOpen] = useState(defaultOpen);
  const [isMounted, setIsMounted] = useState(open);
  const topLayerElement = useTopLayerElement();
  const { refs, floatingStyles } = useFloating({
    open,
    placement: (positioning?.placement ?? "top") as Placement,
    strategy: "fixed",
    middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });
  const isClosing = isMounted && !open;
  const tooltipId = useId();
  const describedBy = isValidElement(children)
    ? (children.props as { "aria-describedby"?: string })["aria-describedby"]
    : undefined;
  const trigger = isValidElement(children)
    ? cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, {
      "aria-describedby": isMounted
        ? [describedBy, tooltipId].filter(Boolean).join(" ")
        : describedBy,
    })
    : children;

  // Keep the tooltip mounted while its exit animation runs.
  useEffect(() => {
    if (open) {
      setIsMounted(true);
      return;
    }

    if (!isMounted) {
      return;
    }

    if (!isMotionEnabled()) {
      setIsMounted(false);
      return;
    }

    const timer = setTimeout(() => setIsMounted(false), POPOVER_EXIT_DURATION);

    return () => clearTimeout(timer);
  }, [isMounted, open]);

  if (disabled) {
    return <>{children}</>;
  }

  const {
    background,
    backgroundColor,
    border,
    borderColor,
    borderRadius,
    className: contentClassName,
    padding,
    style,
    ...restContentProps
  } = (contentProps ?? {}) as Record<string, unknown> & {
    className?: string;
    style?: React.CSSProperties;
  };

  const setFloatingRef = (node: HTMLDivElement | null) => {
    refs.setFloating(node);

    if (typeof ref === "function") {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  return (
    <span
      className="inline-flex"
      onBlur={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      ref={refs.setReference}
    >
      {trigger}
      {isMounted && typeof document !== "undefined"
        ? createPortal(
          <div
            className="pointer-events-none z-50"
            data-placement={positioning?.placement ?? "top"}
            ref={setFloatingRef}
            style={floatingStyles}
          >
            <div
              {...(restContentProps as HTMLAttributes<HTMLDivElement>)}
              className={cn(
                `
                  rounded-md border border-border bg-surface-raised/95 px-2 py-1
                  text-xs wrap-break-word text-text shadow-lg backdrop-blur-xs
                  select-none max-inline-[min(20rem,calc(100vw-2rem))]
                `,
                getTooltipAnimationClass(isClosing),
                contentClassName
              )}
              id={tooltipId}
              role="tooltip"
              style={{
                ...(background ? { background: background as string } : {}),
                ...(backgroundColor ? { backgroundColor: backgroundColor as string } : {}),
                ...(border ? { border: border as string } : {}),
                ...(borderColor ? { borderColor: borderColor as string } : {}),
                ...(borderRadius ? { borderRadius: borderRadius as string } : {}),
                ...(padding ? { padding: padding as string } : {}),
                ...style,
              }}
            >
              {content}
            </div>
          </div>,
          topLayerElement ?? document.body
        )
        : null}
    </span>
  );
});
