import { type Account } from "@amami/core";
import { useGetOperations } from "@amami/data-polling";
import { useSelectedNetwork } from "@amami/state";
import { Separator } from "@amami/components";
import { type TzktCombinedOperation } from "@amami/tzkt";
import { type UIEvent, useCallback, useEffect, useRef, useState } from "react";

import { NoOperations } from "../../components/NoItems";
import {
  OperationListSkeleton,
  OperationTile,
  OperationTileContext,
} from "../../components/OperationTile";

const PAGE_OPERATION_CONTEXT = { mode: "page" as const };
const INITIAL_VISIBLE_ROWS = 24;
const VISIBLE_ROWS_BATCH = 12;
const LOAD_MORE_THRESHOLD = 200;

export const OperationsList = ({ accounts }: { accounts: Account[] }) => {
  const { operations, hasMore, isLoading, isFirstLoad, loadMore } = useGetOperations(accounts);
  const network = useSelectedNetwork();
  // Reset the rendered rows and scroll position when the queried accounts or network change.
  const listKey = `${network.name}:${accounts.map(account => account.address.pkh).sort().join(",")}`;

  if (isFirstLoad) {
    return (
      <div className="mbe-5 flex-1 overflow-y-scroll pe-6 min-block-0">
        <div className="rounded-lg bg-gray-900 px-5">
          <OperationListSkeleton count={7} />
        </div>
      </div>
    );
  }

  if (operations.length === 0) {
    return <NoOperations size="lg" />;
  }

  return (
    <OperationsListContent
      hasMore={hasMore}
      isLoading={isLoading}
      key={listKey}
      loadMore={loadMore}
      operations={operations}
    />
  );
};

const OperationsListContent = ({
  hasMore,
  isLoading,
  loadMore,
  operations,
}: {
  hasMore: boolean;
  isLoading: boolean;
  loadMore: () => Promise<unknown>;
  operations: TzktCombinedOperation[];
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ROWS);

  const revealMore = useCallback(
    () => setVisibleCount(count => Math.min(count + VISIBLE_ROWS_BATCH, operations.length)),
    [operations.length]
  );

  // Keep revealing rows while the rendered content doesn't fill the viewport.
  useEffect(() => {
    const element = scrollRef.current;

    if (!element || element.clientHeight === 0) {
      return;
    }

    if (element.scrollHeight > element.clientHeight) {
      return;
    }

    if (visibleCount < operations.length) {
      revealMore();
      return;
    }

    if (hasMore && !isLoading) {
      void loadMore();
    }
  }, [hasMore, isLoading, loadMore, operations.length, revealMore, visibleCount]);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const element = event.currentTarget;
    const distanceToBottom = element.scrollHeight - element.scrollTop - element.clientHeight;

    if (distanceToBottom > LOAD_MORE_THRESHOLD) {
      return;
    }

    if (visibleCount < operations.length) {
      revealMore();
      return;
    }

    if (hasMore && !isLoading) {
      void loadMore();
    }
  };

  return (
    <div
      className="
        mbe-5 flex-1 overflow-y-scroll pe-6 min-block-0
        motion-safe:animate-content-in
      "
      data-testid="operations-list"
      onScroll={handleScroll}
      ref={scrollRef}
    >
      <div className="rounded-lg bg-gray-900 px-5">
        <OperationTileContext.Provider value={PAGE_OPERATION_CONTEXT}>
          {operations.slice(0, visibleCount).map((operation, i) => {
            const isLast = i === operations.length - 1;
            return (
              <div
                className="py-5 block-22.5"
                data-testid={`operation-row-${operation.id}`}
                key={operation.id}
                style={{ marginBottom: isLast ? "10px" : 0 }}
              >
                <OperationTile operation={operation} />
                {!isLast && (
                  <div>
                    <Separator className="mbs-5" />
                  </div>
                )}
              </div>
            );
          })}
        </OperationTileContext.Provider>
        {isLoading && (
          <>
            <Separator className="mbs-5" />
            <OperationListSkeleton count={1} />
          </>
        )}
      </div>
    </div>
  );
};
