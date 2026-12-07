import { DynamicModalActionsContext, DynamicModalContext, useDynamicModal } from "@amami/components";
import { type AmamiStore, makeStore } from "@amami/state";

import baseUserEvent from "@testing-library/user-event";
import * as testLib from "@testing-library/react";
import { type PropsWithChildren, type ReactNode, act, useMemo } from "react";
import { Provider } from "react-redux";
import { HashRouter } from "react-router";

import { ReactQueryProvider } from "../providers/ReactQueryProvider";
import { AmamiTheme } from "../providers/AmamiTheme";

// can be used to spyOn the openWith and onClose methods
export const dynamicModalContextMock = {
  onClose: vi.fn(),
  openWith: vi.fn(),
  goBack: vi.fn(),
};

const makeWrapper =
  (store: AmamiStore) =>
    ({ children }: PropsWithChildren) => {
      const dynamicModal = useDynamicModal();

      const openWith = dynamicModal.openWith;
      const onClose = dynamicModal.onClose;
      vi.spyOn(dynamicModal, "openWith").mockImplementation(
        async (...args: Parameters<typeof openWith>) => {
          dynamicModalContextMock.openWith(...args);
          return openWith(...args);
        }
      );
      vi.spyOn(dynamicModal, "onClose").mockImplementation((...args: Parameters<typeof onClose>) => {
        dynamicModalContextMock.onClose(...args);
        return onClose(...args);
      });

      const modalActions = useMemo(
        () => ({
          openWith: dynamicModal.openWith,
          goBack: dynamicModal.goBack,
          goToIndex: dynamicModal.goToIndex,
          close: dynamicModal.close,
        }),
        [dynamicModal.openWith, dynamicModal.goBack, dynamicModal.goToIndex, dynamicModal.close]
      );

      return (
        <HashRouter>
          <ReactQueryProvider>
            <AmamiTheme>
              <Provider store={store}>
                <DynamicModalActionsContext.Provider value={modalActions}>
                  <DynamicModalContext.Provider value={dynamicModal}>
                    {children}
                    {dynamicModal.content}
                  </DynamicModalContext.Provider>
                </DynamicModalActionsContext.Provider>
              </Provider>
            </AmamiTheme>
          </ReactQueryProvider>
        </HashRouter>
      );
    };

const customRender = <
  Q extends testLib.Queries = typeof testLib.queries,
  Container extends Element | DocumentFragment = HTMLElement,
  BaseElement extends Element | DocumentFragment = Container,
>(
  ui: ReactNode,
  options?: testLib.RenderOptions<Q, Container, BaseElement> & { store?: AmamiStore }
): testLib.RenderResult<Q, Container, BaseElement> & { store: AmamiStore } => {
  const store = options?.store ?? makeStore();

  return {
    store,
    ...testLib.render(ui, { wrapper: makeWrapper(store), ...options }),
  };
};

const customRenderHook = <
  Result,
  Props,
  Q extends testLib.Queries = typeof testLib.queries,
  Container extends Element | DocumentFragment = HTMLElement,
  BaseElement extends Element | DocumentFragment = Container,
>(
  render: (initialProps: Props) => Result,
  options?: testLib.RenderHookOptions<Props, Q, Container, BaseElement> & {
    store?: AmamiStore;
  }
): testLib.RenderHookResult<Result, Props> & { store?: AmamiStore } => {
  const store = options?.store ?? makeStore();

  return {
    store,
    ...testLib.renderHook(render, { wrapper: makeWrapper(store), ...options }),
  };
};

// re-export everything
// override render methods
export { customRender as render, customRenderHook as renderHook, act };
export const { fireEvent, screen, waitFor, within } = testLib;

export const userEvent = {
  ...baseUserEvent,
  setup: (options?: Parameters<typeof baseUserEvent.setup>[0]) =>
    baseUserEvent.setup({ pointerEventsCheck: 0, ...options }),
};
export type { UserEvent } from "@testing-library/user-event";
