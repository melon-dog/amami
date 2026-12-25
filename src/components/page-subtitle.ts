import { useSyncExternalStore } from "react";

let currentSubtitle: string | undefined;

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => currentSubtitle;

export const setPageSubtitle = (subtitle?: string) => {
  if (currentSubtitle === subtitle) {
    return;
  }

  currentSubtitle = subtitle;
  listeners.forEach(listener => listener());
};

export const usePageSubtitleValue = () =>
  useSyncExternalStore(subscribe, getSnapshot, () => undefined);
