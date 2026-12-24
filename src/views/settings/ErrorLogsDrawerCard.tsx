import { errorsActions, useAppSelector } from "@amami/state";
import { type ErrorContext, formatDateTime } from "@amami/utils";
import { Button, ButtonLink, Separator } from "@amami/components";

import { useDispatch } from "react-redux";

import { SettingsDrawerCard } from "./SettingsDrawer";
import { OutlineExclamationCircleIcon } from "../../assets/icons";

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
      <div className="mbe-4 flex items-center justify-end gap-2">
        <div className="flex items-center gap-2">
          <ButtonLink
            download="AmamiErrorLogs.json"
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
      {errors.map((error, index) => (
        <ErrorLogRow key={`${error.timestamp}-${index}`} errorLog={error} />
      ))}
    </div>
  );
};

const ErrorLogRow = ({ errorLog }: { errorLog: ErrorContext }) => (
  <>
    <Separator className="my-1" />
    <div className="flex justify-between py-3">
      <div className="flex">
        <OutlineExclamationCircleIcon className="me-2 mbs-px" />
        <div className="flex flex-col">
          <h2 className="text-sm font-semibold break-all">{errorLog.description}</h2>
          <p className="text-sm text-text-muted">
            {formatDateTime(new Date(errorLog.timestamp))}
          </p>
        </div>
      </div>
    </div>
  </>
);
