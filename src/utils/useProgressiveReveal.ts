import { type UIEvent, useCallback, useEffect, useRef, useState } from "react";

const LOAD_MORE_THRESHOLD = 200;

/**
 * Progressively reveals a long list of already-known items as its scroll
 * container is scrolled, and optionally fetches the next remote page once
 * every rendered item fits on screen.
 *
 * Spread `containerProps` onto the scroll container.
 */
export const useProgressiveReveal = ({
  batchSize,
  initialCount,
  isLoading = false,
  itemCount,
  loadMore,
}: {
  batchSize: number;
  initialCount: number;
  itemCount: number;
  isLoading?: boolean;
  loadMore?: () => Promise<unknown>;
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(initialCount);

  const revealMore = useCallback(
    () => setVisibleCount(count => Math.min(count + batchSize, itemCount)),
    [batchSize, itemCount]
  );

  const revealOrLoadMore = useCallback(() => {
    if (visibleCount < itemCount) {
      revealMore();
      return;
    }

    if (loadMore && !isLoading) {
      void loadMore();
    }
  }, [isLoading, itemCount, loadMore, revealMore, visibleCount]);

  // Keep revealing items while the rendered content doesn't fill the viewport.
  useEffect(() => {
    const element = scrollRef.current;

    if (!element || element.clientHeight === 0) {
      return;
    }

    if (element.scrollHeight > element.clientHeight) {
      return;
    }

    revealOrLoadMore();
  }, [revealOrLoadMore]);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const element = event.currentTarget;
    const distanceToBottom = element.scrollHeight - element.scrollTop - element.clientHeight;

    if (distanceToBottom > LOAD_MORE_THRESHOLD) {
      return;
    }

    revealOrLoadMore();
  };

  return {
    containerProps: { onScroll: handleScroll, ref: scrollRef },
    hasHiddenItems: visibleCount < itemCount,
    visibleCount,
  };
};
