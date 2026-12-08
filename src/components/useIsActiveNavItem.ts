import { useLayoutEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router";

import { getNavSection } from "./navigation";

const getInitialPathname = () => {
  if (typeof window === "undefined") {
    return "/";
  }

  return window.location.hash.replace(/^#/, "") || "/";
};

let currentPathname = getInitialPathname();

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const updatePathname = (pathname: string) => {
  if (currentPathname === pathname) {
    return;
  }

  currentPathname = pathname;
  listeners.forEach(listener => listener());
};

export const useIsActiveNavItem = (to: string) =>
  useSyncExternalStore(
    subscribe,
    () => getNavSection(currentPathname) === to,
    () => false
  );

/**
 * Keeps the navbar's external location store in sync with React Router
 * without subscribing the whole sidebar to location changes.
 */
export const LocationSync = () => {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    updatePathname(pathname);
  }, [pathname]);

  return null;
};
