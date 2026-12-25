import { errorsActions, useAppSelector } from "@amami/state";
import { type ErrorContext, formatDateTime } from "@amami/utils";
import { Button, ButtonLink, Separator } from "@amami/components";

import { useDispatch } from "react-redux";

import { SettingsDrawerCard } from "./SettingsDrawer";
import { OutlineExclamationCircleIcon } from "../../assets/icons";
import { JsonCopyButton } from "../../components/Json/JsonCopyButton";

export const ErrorLogsDrawerCard = () => (
  <SettingsDrawerCard left="Error Logs" title="Error Logs">
    <ErrorLogsDrawerBody />
  </SettingsDrawerCard>
);

const ErrorLogsDrawerBody = () => {
  const errors = [...useAppSelector(s => s.errors)].reverse();
  const dispatch = useDispatch();

  const clearErrors = () => dispatch(errorsActions.reset());

  return (
    <div className="flex flex-col block-full">
      {errors.length === 0 ? (
        <p className="py-8 text-center text-sm text-text-muted select-none">
          No error logs recorded.
        </p>
      ) : (
        <>
          <div className="mbe-3 flex items-center justify-between gap-2">
            <p className="text-xs text-text-muted select-none">
              {errors.length} {errors.length === 1 ? "error" : "errors"} recorded
            </p>
            <div className="flex items-center gap-2">
              <ButtonLink
                download={`amami-logs-${new Date().toISOString().slice(0, 10)}.json`}
                href={`data:application/json;charset=utf-8,${encodeURIComponent(
                  JSON.stringify(errors)
                )}`}
                variant="tertiary"
              >
                Download error logs
              </ButtonLink>
              <Button onClick={clearErrors} variant="warning">
                Clear All
              </Button>
            </div>
          </div>
          <ul className="flex flex-col">
            {errors.map((error, index) => (
              <li key={`${error.timestamp}-${index}`}>
                {index > 0 && <Separator className="border-border" />}
                <ErrorLogRow errorLog={error} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

const ErrorLogRow = ({ errorLog }: { errorLog: ErrorContext }) => (
  <div className="flex items-start gap-2 py-2">
    <OutlineExclamationCircleIcon className="
      mbs-px shrink-0 text-warning block-4 inline-4
    " />
    <div className="flex flex-1 flex-col min-inline-0">
      <h2 className="text-sm wrap-break-word">{errorLog.description}</h2>
      <p className="font-mono text-xs text-text-muted">
        {formatDateTime(new Date(errorLog.timestamp))}
      </p>
    </div>
    <JsonCopyButton value={JSON.stringify(errorLog, null, 2)} />
  </div>
);