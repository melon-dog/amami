import { type AmamiStore, makeStore } from "@amami/state";
import baseUserEvent from "@testing-library/user-event";
import * as testLib from "@testing-library/react";
import { type PropsWithChildren, type ReactNode, act, useMemo } from "react";
import { Provider } from "react-redux";

import {
  DynamicModalActionsContext,
  DynamicModalContext,
  useDynamicModal,
} from "./components/DynamicDisclosure";
export const userEvent = {
  ...baseUserEvent,
  setup: (options?: Parameters<typeof baseUserEvent.setup>[0]) =>
    baseUserEvent.setup({ pointerEventsCheck: 0, ...options }),
};
export type { UserEvent } from "@testing-library/user-event";

const makeWrapper =
  (store: AmamiStore) =>
    ({ children }: PropsWithChildren) => {
      const modalDisclosure = useDynamicModal();
      const modalActions = useMemo(
        () => ({
          openWith: modalDisclosure.openWith,
          goBack: modalDisclosure.goBack,
          goToIndex: modalDisclosure.goToIndex,
          close: modalDisclosure.close,
        }),
        [
          modalDisclosure.openWith,
          modalDisclosure.goBack,
          modalDisclosure.goToIndex,
          modalDisclosure.close,
        ]
      );

      return (
        <DynamicModalActionsContext.Provider value={modalActions}>
          <DynamicModalContext.Provider value={modalDisclosure}>
            <Provider store={store}>{children}</Provider>
            {modalDisclosure.content}
          </DynamicModalContext.Provider>
        </DynamicModalActionsContext.Provider>
      );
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
): testLib.RenderHookResult<Result, Props> & { store: AmamiStore } => {
  const store = options?.store ?? makeStore();

  return {
    store,
    ...testLib.renderHook(render, { wrapper: makeWrapper(store), ...options }),
  };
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

export { act, customRenderHook as renderHook, customRender as render };
export const { fireEvent, screen, waitFor, within } = testLib;
