import { useEffect, useRef } from "react";

const MODAL_HISTORY_KEY = "__amamiModal";
let pendingBack: Promise<void> | null = null;
let modalSequence = 0;

/**
 * Adds a history entry while a modal is mounted so the browser/device back
 * button closes it instead of navigating away. Programmatic closes remove the
 * entry again. New modals wait for a pending back traversal before pushing
 * their own entry, preventing a stale popstate from closing the next modal.
 */
export const useHistoryBackDismiss = (onDismiss: () => void) => {
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    let disposed = false;
    let entered = false;
    let dismissedByPop = false;
    let marker = "";

    const handlePopState = () => {
      if (window.history.state?.[MODAL_HISTORY_KEY] === marker) {
        return;
      }
      dismissedByPop = true;
      onDismissRef.current();
    };

    const enter = () => {
      if (disposed) {
        return;
      }
      entered = true;
      marker = `keyring-password-${Date.now()}-${++modalSequence}`;
      const previousState =
        window.history.state && typeof window.history.state === "object"
          ? window.history.state
          : {};
      window.history.pushState(
        { ...previousState, [MODAL_HISTORY_KEY]: marker },
        ""
      );
      window.addEventListener("popstate", handlePopState);
    };

    if (pendingBack) {
      void pendingBack.then(enter);
    } else {
      enter();
    }

    return () => {
      disposed = true;
      if (entered) {
        window.removeEventListener("popstate", handlePopState);
      }
      if (
        entered &&
        !dismissedByPop &&
        window.history.state?.[MODAL_HISTORY_KEY] === marker
      ) {
        const back = new Promise<void>(resolve => {
          window.addEventListener("popstate", () => resolve(), { once: true });
          window.history.back();
        });
        pendingBack = back;
        void back.finally(() => {
          if (pendingBack === back) {
            pendingBack = null;
          }
        });
      }
    };
  }, []);
};
