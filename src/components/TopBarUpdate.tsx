import { IconButton, cn } from "@amami/components";
import { assetsActions, useAppDispatch, useIsLoading, useLastTimeUpdated } from "@amami/state";
import { differenceInMinutes, formatDistance } from "@amami/utils";

import { memo, useCallback, useEffect, useRef, useState } from "react";

import { FetchingIcon } from "../assets/icons";
import { CheckIcon } from "../assets/icons/CheckIcon";

export const UpdateButton = memo(function UpdateButton() {
  const lastTimeUpdated = useLastTimeUpdated();

  if (lastTimeUpdated === null) {
    return null;
  }

  return <UpdateButtonContent lastTimeUpdated={lastTimeUpdated} />;
});

const ManualRefetchWatcher = ({ onDone }: { onDone: () => void }) => {
  const isLoading = useIsLoading();
  const hasStarted = useRef(false);

  useEffect(() => {
    if (isLoading) {
      hasStarted.current = true;
    } else if (hasStarted.current) {
      onDone();
    }
  }, [isLoading, onDone]);

  return null;
};

const UpdateButtonContent = ({ lastTimeUpdated }: { lastTimeUpdated: string }) => {
  const dispatch = useAppDispatch();
  const [showUpdatedJustNow, setShowUpdatedJustNow] = useState(false);
  const [isManualRefetching, setIsManualRefetching] = useState(false);

  const onManualRefetchDone = useCallback(() => {
    setIsManualRefetching(false);
    setShowUpdatedJustNow(true);
  }, []);

  useEffect(() => {
    if (!showUpdatedJustNow) {
      return;
    }

    const timeout = setTimeout(() => setShowUpdatedJustNow(false), 1500);

    return () => clearTimeout(timeout);
  }, [showUpdatedJustNow]);

  const onClick = () => {
    setIsManualRefetching(true);
    dispatch(assetsActions.refetch());
  };

  const showLastTimeUpdated = differenceInMinutes(new Date(), new Date(lastTimeUpdated)) >= 2;

  return (
    <>
      {isManualRefetching && <ManualRefetchWatcher onDone={onManualRefetchDone} />}
      <div className="
        relative hidden text-xs text-text-muted select-none
        md:block
      ">
        <span
          className={cn(
            "transition-opacity duration-200",
            showLastTimeUpdated && !showUpdatedJustNow ? "opacity-100" : `
              opacity-0
            `
          )}
        >
          {`Updated ${formatDistance(new Date(lastTimeUpdated), new Date())} ago`}
        </span>
        <span
          className={cn(
            `
              absolute inset-e-0 inset-bs-0 text-end transition-opacity
              duration-200
            `,
            showUpdatedJustNow ? "opacity-100" : "opacity-0"
          )}
        >
          Updated just now
        </span>
      </div>
      <IconButton
        className={cn(
          `
            ms-2 me-8 rounded-md text-text-muted transition-colors block-8
            inline-8
            hover:bg-surface-raised/70 hover:text-text
          `,
          (showUpdatedJustNow || isManualRefetching) && "pointer-events-none"
        )}
        aria-label="refetch"
        data-testid="refetch-button"
        disabled={showUpdatedJustNow}
        loading={isManualRefetching}
        onClick={onClick}
        variant="unstyled"
      >
        <span className="grid place-items-center block-6 inline-6">
          <FetchingIcon
            className={cn(
              "col-start-1 row-start-1 transition-opacity duration-200",
              showUpdatedJustNow ? "opacity-0" : "opacity-100 delay-200"
            )}
            stroke="currentColor"
          />
          <CheckIcon
            className={cn(
              `
                col-start-1 row-start-1 text-success transition-opacity
                duration-200
              `,
              showUpdatedJustNow ? "opacity-100" : "opacity-0"
            )}
            stroke="currentColor"
          />
        </span>
      </IconButton>
    </>
  );
};
