import { Dialog, Drawer, Portal } from "../../ui";
import { cloneDeep, merge } from "@amami/utils";
import {
  type PropsWithChildren,
  type ReactElement,
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type DisclosureProps = {
  onClose?: () => void | Promise<void>;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "full";
  closeOnEsc?: boolean;
  closeOnOverlayClick?: boolean;
  canBeOverridden?: boolean;
};

interface DynamicDisclosureContextType {
  openWith: (content: ReactElement, props?: DisclosureProps) => Promise<void>;
  onClose: () => void;
  close: () => void;
  isOpen: boolean;
  goBack: () => void;
  goToIndex: (index: number) => void;
  hasPrevious: boolean;
  canBeOverridden: boolean;
  formValues: Record<string, any>;
  allFormValues: Record<string, any>;
}

export type DynamicModalActions = Pick<
  DynamicDisclosureContextType,
  "openWith" | "goBack" | "goToIndex"
> & { close: () => void };

const defaultModalActions: DynamicModalActions = {
  openWith: async () => { },
  goBack: () => { },
  goToIndex: () => { },
  close: () => { },
};

const defaultContextValue = {
  openWith: async () => { },
  onClose: () => { },
  close: () => { },
  goBack: () => { },
  goToIndex: () => { },
  isOpen: false,
  hasPrevious: false,
  canBeOverridden: false,
  formValues: {},
  allFormValues: {},
};

/**
 * You need to wrap the app into `DynamicDisclosureProvider` and then
 * use it in components as `useDynamicModalContext` to interact with the modal.
 */
export const DynamicModalContext = createContext<DynamicDisclosureContextType>(defaultContextValue);
export const DynamicModalActionsContext =
  createContext<DynamicModalActions>(defaultModalActions);
export const DynamicDrawerContext =
  createContext<DynamicDisclosureContextType>(defaultContextValue);

/* istanbul ignore next */
export const useDynamicModalContext = () => useContext(DynamicModalContext);
/* istanbul ignore next */
export const useDynamicModalActions = () => useContext(DynamicModalActionsContext);
/* istanbul ignore next */
export const useDynamicDrawerContext = () => useContext(DynamicDrawerContext);

type DisclosureStackItem = {
  content: ReactElement;
  props: DisclosureProps & {
    onClose: () => void | Promise<void>;
  };
  formValues: Record<string, any>;
};

/**
 * It's easier to have just one global place where you can put a modal
 * and open it from anywhere in the app instead of including a modal related
 * code in each place where it's used. Sometimes, it's even a problem because we
 * need to have a modal next to a button that was created in a loop (e.g. lots of unused data).
 *
 * This hook solves this problem. It wraps the whole app in a context provider so that any
 * component can open a modal from anywhere in the app using the `openWith` function.
 * This hook should be used only once in the app. You place the modal wrapper and then
 * use the `openWith` provided by the `DynamicDisclosureContext` in components.
 *
 */
type DisclosureState = {
  stack: DisclosureStackItem[];
  currentIndex: number;
};

const INITIAL_DISCLOSURE_STATE: DisclosureState = {
  stack: [],
  currentIndex: -1,
};

export const useDynamicDisclosure = () => {
  const [disclosure, setDisclosure] = useState<DisclosureState>(INITIAL_DISCLOSURE_STATE);
  const { stack, currentIndex } = disclosure;

  const openWith = useCallback(async (content: ReactElement, props: DisclosureProps = {}) => {
    const onClose = () => {
      setDisclosure(INITIAL_DISCLOSURE_STATE);
      return props.onClose?.();
    };

    setDisclosure(previous => ({
      stack: [...previous.stack, { content, props: { ...props, onClose }, formValues: {} }],
      currentIndex: previous.currentIndex + 1,
    }));

    return Promise.resolve();
  }, []);

  const goBack = useCallback(() => {
    setDisclosure(previous => ({
      stack: previous.stack.slice(0, -1),
      currentIndex: previous.currentIndex - 1,
    }));
  }, []);

  const goToIndex = useCallback((index = -1) => {
    setDisclosure(previous => {
      if (index >= 0 && index < previous.stack.length) {
        // Go to specific index
        return { stack: previous.stack.slice(0, index + 1), currentIndex: index };
      }

      // Default behavior: go back one step
      return {
        stack: previous.stack.slice(0, -1),
        currentIndex: previous.currentIndex - 1,
      };
    });
  }, []);

  const currentItem = currentIndex >= 0 ? stack.at(currentIndex) ?? null : null;
  const currentItemRef = useRef<DisclosureStackItem | null>(currentItem);
  currentItemRef.current = currentItem;

  const close = useCallback(() => {
    void currentItemRef.current?.props.onClose();
  }, []);

  // Note: be careful not to use the same form input names
  // otherwise, the values will be overwritten with the ones from the latest form
  const allFormValues = stack
    .map(item => item.formValues)
    .reduce((acc, curr) => merge(acc, cloneDeep(curr)), {});

  return {
    isOpen: !!currentItem,
    onClose: currentItem?.props.onClose || (() => { }),
    close,
    openWith,
    goBack,
    goToIndex,
    content: currentItem?.content,
    props: (currentItem?.props || {}) as DisclosureStackItem["props"],
    formValues: currentItem?.formValues || {},
    hasPrevious: stack.length > 1,
    allFormValues,
    canBeOverridden: !!currentItem?.props.canBeOverridden,
    closeOnOverlayClick: !!currentItem?.props.closeOnOverlayClick,
  };
};

export const useDynamicModal = () => {
  const disclosure = useDynamicDisclosure();

  const { isOpen, props, content, onClose, closeOnOverlayClick } = disclosure;
  const [lastContent, setLastContent] = useState<ReactElement | null>(null);
  const {
    onClose: _onClose,
    closeOnEsc,
    closeOnOverlayClick: closeOnOverlayClickProp,
    canBeOverridden: _canBeOverridden,
    ...rootProps
  } = props;

  useLayoutEffect(() => {
    if (content) {
      setLastContent(content);
    }
  }, [content]);

  const handleExitComplete = useCallback(() => {
    setLastContent(null);
  }, []);

  const shouldRender = isOpen || lastContent !== null;

  return {
    ...disclosure,
    content: shouldRender ? (
      <Dialog.Root
        {...rootProps}
        closeOnEscape={closeOnEsc}
        closeOnInteractOutside={closeOnOverlayClickProp ?? closeOnOverlayClick}
        onExitComplete={handleExitComplete}
        onOpenChange={e => {
          if (!e.open) {
            void onClose();
          }
        }}
        open={isOpen}
        placement="center"
        preventScroll={false}
      >
        <Portal>
          <Dialog.Backdrop />
          {content ?? lastContent}
        </Portal>
      </Dialog.Root>
    ) : null,
  };
};

export const useDynamicDrawer = () => {
  const disclosure = useDynamicDisclosure();

  const { isOpen, content, props, onClose } = disclosure;
  const [lastContent, setLastContent] = useState<ReactElement | null>(null);
  const {
    onClose: _onClose,
    closeOnEsc,
    closeOnOverlayClick,
    canBeOverridden: _canBeOverridden,
    size: _size,
    ...rootProps
  } = props;

  useLayoutEffect(() => {
    if (content) {
      setLastContent(content);
    }
  }, [content]);

  const handleExitComplete = useCallback(() => {
    setLastContent(null);
  }, []);

  const shouldRender = isOpen || lastContent !== null;

  return {
    ...disclosure,
    content: shouldRender ? (
      <Drawer.Root
        {...rootProps}
        closeOnEscape={closeOnEsc}
        closeOnInteractOutside={closeOnOverlayClick}
        onExitComplete={handleExitComplete}
        onOpenChange={e => {
          if (!e.open) {
            void onClose();
          }
        }}
        open={isOpen}
        placement="end"
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>{content ?? lastContent}</Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    ) : null,
  };
};

const useModalActions = (modal: DynamicModalActions) =>
  useMemo(
    () => ({
      openWith: modal.openWith,
      goBack: modal.goBack,
      goToIndex: modal.goToIndex,
      close: modal.close,
    }),
    [modal.openWith, modal.goBack, modal.goToIndex, modal.close]
  );

export const DynamicModalProvider = ({ children }: PropsWithChildren) => {
  const modalDisclosure = useDynamicModal();
  const actions = useModalActions(modalDisclosure);

  return (
    <DynamicModalActionsContext.Provider value={actions}>
      <DynamicModalContext.Provider value={modalDisclosure}>
        {children}
        {modalDisclosure.content}
      </DynamicModalContext.Provider>
    </DynamicModalActionsContext.Provider>
  );
};

export const DynamicDisclosureProvider = ({ children }: PropsWithChildren) => {
  const modalDisclosure = useDynamicModal();
  const drawerDisclosure = useDynamicDrawer();
  const modalActions = useModalActions(modalDisclosure);

  return (
    <DynamicModalActionsContext.Provider value={modalActions}>
      <DynamicModalContext.Provider value={modalDisclosure}>
        <DynamicDrawerContext.Provider value={drawerDisclosure}>
          {children}
          {drawerDisclosure.content}
          {modalDisclosure.content}
        </DynamicDrawerContext.Provider>
      </DynamicModalContext.Provider>
    </DynamicModalActionsContext.Provider>
  );
};
