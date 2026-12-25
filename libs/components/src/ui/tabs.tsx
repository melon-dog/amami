import {
  type ComponentPropsWithoutRef,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  createContext,
  forwardRef,
  useContext,
  useId,
  useState,
} from "react";

import { cn } from "./utils";

type TabsContextValue = {
  baseId: string;
  setValue: (value: string) => void;
  value: string;
};

const TabsContext = createContext<TabsContextValue | undefined>(undefined);

type TabsRootProps = HTMLAttributes<HTMLDivElement> & {
  defaultValue?: string;
  onValueChange?: (details: { value: string }) => void;
  value?: string;
};

const TabsRoot = forwardRef<HTMLDivElement, TabsRootProps>(function TabsRoot(
  { children, className, defaultValue, onValueChange, value: valueProp, ...props },
  ref
) {
  const baseId = useId();
  const fallbackValue = useId();
  const [internalValue, setInternalValue] = useState(defaultValue ?? fallbackValue);
  const value = valueProp ?? internalValue;

  const setValue = (nextValue: string) => {
    if (valueProp === undefined) {
      setInternalValue(nextValue);
    }

    onValueChange?.({ value: nextValue });
  };

  return (
    <TabsContext.Provider value={{ baseId, setValue, value }}>
      <div className={cn("flex flex-col", className)} ref={ref} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
});

const TabsList = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function TabsList(
  { className, ...props },
  ref
) {
  return (
    <div
      className={cn("flex items-center border-be-2 border-white/15", className)}
      ref={ref}
      role="tablist"
      {...props}
    />
  );
});

export type TabsTriggerProps = ComponentPropsWithoutRef<"button"> & {
  value: string;
};

const tabId = (baseId: string, value: string) => `${baseId}-tab-${encodeURIComponent(value)}`;
const tabPanelId = (baseId: string, value: string) =>
  `${baseId}-panel-${encodeURIComponent(value)}`;

const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(function TabsTrigger(
  { className, value, ...props },
  ref
) {
  const context = useContext(TabsContext);
  const isActive = context?.value === value;

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      return;
    }

    event.preventDefault();
    const tabs = Array.from(
      event.currentTarget
        .closest('[role="tablist"]')
        ?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []
    );
    const currentIndex = tabs.indexOf(event.currentTarget);

    if (currentIndex === -1) {
      return;
    }

    let nextIndex = currentIndex;

    if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    const nextTab = tabs[nextIndex];
    nextTab.focus();
    nextTab.click();
  };

  return (
    <button
      aria-controls={context ? tabPanelId(context.baseId, value) : undefined}
      aria-selected={isActive}
      className={cn(
        `
          -mbe-0.5 border-be-2 border-transparent px-3 pbe-2 text-sm
          text-text-muted transition-colors
          hover:text-text
          aria-selected:border-selected
        `,
        isActive && "font-semibold text-text",
        className
      )}
      data-state={isActive ? "active" : "inactive"}
      id={context ? tabId(context.baseId, value) : undefined}
      onClick={() => context?.setValue(value)}
      onKeyDown={onKeyDown}
      ref={ref}
      role="tab"
      tabIndex={isActive ? 0 : -1}
      type="button"
      {...props}
    />
  );
});

const TabsContentGroup = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function TabsContentGroup({ className, ...props }, ref) {
    return <div className={cn("block-full", className)} ref={ref} {...props} />;
  }
);

type TabsContentProps = HTMLAttributes<HTMLDivElement> & {
  value: string;
};

const TabsContent = forwardRef<HTMLDivElement, TabsContentProps>(function TabsContent(
  { className, value, ...props },
  ref
) {
  const context = useContext(TabsContext);

  return (
    <div
      aria-labelledby={context ? tabId(context.baseId, value) : undefined}
      className={cn(className)}
      hidden={context?.value !== value}
      id={context ? tabPanelId(context.baseId, value) : undefined}
      ref={ref}
      role="tabpanel"
      {...props}
    />
  );
});

export const Tabs = {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  ContentGroup: TabsContentGroup,
  Content: TabsContent,
};

/** Value of the closest {@link Tabs.Root}, undefined outside of one. */
export const useTabsValue = () => useContext(TabsContext)?.value;
