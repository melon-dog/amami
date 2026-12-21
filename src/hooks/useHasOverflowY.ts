import { useEffect, useState } from "react";

/**
 * Tracks whether an element overflows vertically. `revision` re-checks the
 * element when its content changes for a reason the observer cannot see.
 */
export const useHasOverflowY = <T extends HTMLElement>(revision?: unknown) => {
  const [node, setNode] = useState<T | null>(null);
  const [hasOverflow, setHasOverflow] = useState(false);

  useEffect(() => {
    if (!node) {
      return;
    }
    const check = () => setHasOverflow(node.scrollHeight > node.clientHeight);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(node);
    Array.from(node.children).forEach(child => observer.observe(child));
    return () => observer.disconnect();
  }, [node, revision]);

  return { hasOverflow, setNode };
};
