import { useSyncExternalStore } from "react";

// Keeps track of native dialogs rendered in the top layer so portals such as
// the toaster can be mounted inside the topmost dialog. Content rendered
// outside a modal dialog is inert, so toasts need to live inside it.
type Listener = () => void;

const elements: HTMLElement[] = [];
const listeners = new Set<Listener>();

const emit = () => listeners.forEach(listener => listener());

export const registerTopLayerElement = (element: HTMLElement) => {
  elements.push(element);
  emit();

  return () => {
    const index = elements.indexOf(element);

    if (index !== -1) {
      elements.splice(index, 1);
      emit();
    }
  };
};

const getSnapshot = () => elements.at(-1) ?? null;

export const getTopLayerElement = getSnapshot;

const subscribe = (listener: Listener) => {
  listeners.add(listener);

  return () => listeners.delete(listener);
};

export const useTopLayerElement = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
