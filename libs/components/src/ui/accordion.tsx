import {
  type ComponentPropsWithoutRef,
  type HTMLAttributes,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { cn } from "./utils";

type AccordionContextValue = {
  subscribe: (listener: () => void) => () => void;
  isOpen: (value: string) => boolean;
  toggle: (value: string) => void;
};

const noopSubscribe = () => () => { };

const AccordionContext = createContext<AccordionContextValue | undefined>(undefined);

type AccordionRootProps = HTMLAttributes<HTMLDivElement> & {
  collapsible?: boolean;
  defaultValue?: string | string[];
  multiple?: boolean;
  onValueChange?: (details: { value: string[] }) => void;
  value?: string | string[];
};

const toArray = (value?: string | string[]) => {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
};

const AccordionRoot = forwardRef<HTMLDivElement, AccordionRootProps>(function AccordionRoot(
  {
    children,
    className,
    collapsible = false,
    defaultValue,
    multiple = false,
    onValueChange,
    value: valueProp,
    ...props
  },
  ref
) {
  const [internalValue, setInternalValue] = useState<string[]>(() => toArray(defaultValue));
  const values = valueProp !== undefined ? toArray(valueProp) : internalValue;

  const valuesRef = useRef(values);
  valuesRef.current = values;

  const multipleRef = useRef(multiple);
  multipleRef.current = multiple;
  const collapsibleRef = useRef(collapsible);
  collapsibleRef.current = collapsible;
  const valuePropRef = useRef(valueProp);
  valuePropRef.current = valueProp;
  const onValueChangeRef = useRef(onValueChange);
  onValueChangeRef.current = onValueChange;

  const listenersRef = useRef(new Set<() => void>());

  const subscribe = useCallback((listener: () => void) => {
    listenersRef.current.add(listener);

    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const isOpen = useCallback((value: string) => valuesRef.current.includes(value), []);

  const toggle = useCallback((value: string) => {
    const currentValues = valuesRef.current;
    const isCurrentlyOpen = currentValues.includes(value);
    let nextValues: string[];

    if (multipleRef.current) {
      nextValues = isCurrentlyOpen
        ? currentValues.filter(current => current !== value)
        : [...currentValues, value];
    } else if (isCurrentlyOpen) {
      nextValues = collapsibleRef.current ? [] : currentValues;
    } else {
      nextValues = [value];
    }

    if (valuePropRef.current === undefined) {
      setInternalValue(nextValues);
    }

    onValueChangeRef.current?.({ value: nextValues });
  }, []);

  useEffect(() => {
    listenersRef.current.forEach(listener => listener());
  }, [values]);

  const contextValue = useMemo(
    () => ({ isOpen, subscribe, toggle }),
    [isOpen, subscribe, toggle]
  );

  return (
    <AccordionContext.Provider value={contextValue}>
      <div className={cn("flex flex-col", className)} ref={ref} {...props}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
});

type AccordionItemContextValue = {
  isOpen: boolean;
  toggle: () => void;
  value: string;
};

const AccordionItemContext = createContext<AccordionItemContextValue | undefined>(undefined);

type AccordionItemProps = HTMLAttributes<HTMLDivElement> & {
  value?: string;
};

const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem(
  { children, className, value, ...props },
  ref
) {
  const context = useContext(AccordionContext);
  const fallbackValue = useId();
  const itemValue = value ?? fallbackValue;
  const open = useSyncExternalStore(
    context?.subscribe ?? noopSubscribe,
    () => context?.isOpen(itemValue) ?? false,
    () => false
  );

  return (
    <AccordionItemContext.Provider
      value={{ isOpen: open, toggle: () => context?.toggle(itemValue), value: itemValue }}
    >
      <div className={cn("overflow-hidden", className)} ref={ref} {...props}>
        {children}
      </div>
    </AccordionItemContext.Provider>
  );
});

const AccordionItemTrigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<"button">>(
  function AccordionItemTrigger({ children, className, ...props }, ref) {
    const context = useContext(AccordionItemContext);

    return (
      <button
        aria-expanded={context?.isOpen}
        className={cn("flex items-center justify-between text-start inline-full", className)}
        onClick={() => context?.toggle()}
        ref={ref}
        type="button"
        {...props}
      >
        {children}
      </button>
    );
  }
);

const AccordionItemIndicator = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function AccordionItemIndicator({ className, ...props }, ref) {
    const context = useContext(AccordionItemContext);

    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex text-text-muted transition-transform",
          context?.isOpen && "rotate-180",
          className
        )}
        ref={ref}
        {...props}
      >
        <svg fill="none" height="8" viewBox="0 0 14 8" width="14">
          <path
            d="M1 1L7 7L13 1"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      </span>
    );
  }
);

const AccordionItemContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & {
  unmountOnClose?: boolean;
}>(function AccordionItemContent({ children, className, unmountOnClose, ...props }, ref) {
  const context = useContext(AccordionItemContext);
  const isOpen = context?.isOpen ?? false;

  if (unmountOnClose && !isOpen) {
    return null;
  }

  return (
    <div
      className={cn(
        `
          grid transition-[grid-template-rows] duration-200 ease-out
          motion-reduce:transition-none
          starting:grid-rows-[0fr]
        `,
        isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
      )}
      inert={!isOpen}
      ref={ref}
      {...props}
    >
      <div className={cn("min-block-0", className)}>{children}</div>
    </div>
  );
});

const AccordionItemBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function AccordionItemBody({ className, ...props }, ref) {
    return <div className={cn(className)} ref={ref} {...props} />;
  }
);

export const Accordion = {
  Root: AccordionRoot,
  Item: AccordionItem,
  ItemTrigger: AccordionItemTrigger,
  ItemIndicator: AccordionItemIndicator,
  ItemContent: AccordionItemContent,
  ItemBody: AccordionItemBody,
};
