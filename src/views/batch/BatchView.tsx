import { Button, IconButton, Separator, useDynamicModalActions } from "@amami/components";
import {
  type Account,
  type AccountOperations,
  type Operation,
  estimate,
  operationsToBatchParams,
} from "@amami/core";
import {
  useAsyncActionHandler,
  useClearBatch,
  useRemoveBatchItem,
  useSelectedNetwork,
} from "@amami/state";
import { TEZ } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import type { OperationContentsAndResult } from "@taquito/rpc";
import { TezosOperationError } from "@taquito/taquito";
import { useEffect, useRef, useState } from "react";

import { AccountSmallTile } from "./AccountSmallTile";
import { OperationEstimationStatus } from "./OperationEstimationStatus";
import { OperationRecipient } from "../../components/OperationDetails/OperationRecipient";
import { OperationView } from "../../components/OperationDetails/OperationView";
import { TrashIcon } from "../../assets/icons";
import { accountIconGradient } from "../../components/AccountTile/AccountTile";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import { SignPage } from "../../components/SendFlow/Batch/SignPage";
import { headerText } from "../../components/SendFlow/SignPageHeader";

const BATCH_CHANGED_ERROR =
  "The batch changed while it was being estimated. Please review it and try again.";

const RightHeader = ({
  operations: accountOperations,
  onSubmit,
  isLoading,
}: {
  operations: AccountOperations;
  onSubmit: () => Promise<void>;
  isLoading: boolean;
}) => {
  const { type: operationsType, sender, operations } = accountOperations;
  const { openWith } = useDynamicModalActions();

  return (
    <div className="items-center justify-between" data-testid="right-header">
      <p className="inline-block text-sm text-gray-400">
        {`${operations.length} transaction${operations.length === 1 ? "" : "s"}`}
      </p>
      <Button className="ms-7.5" loading={isLoading} onClick={onSubmit} variant="primary">
        {headerText(operationsType, "batch")}
      </Button>
      <IconButton
        className="ms-4 rounded-sm"
        aria-label="remove-batch"
        data-testid="remove-batch"
        disabled={isLoading}
        onClick={() =>
          openWith(<ClearBatchConfirmationModal sender={sender} />, {
            size: "sm",
          })
        }
        variant="circle"
      >
        <TrashIcon className="stroke-gray-300" />
      </IconButton>
    </div>
  );
};

const prettyOperationType = (operation: Operation) => {
  switch (operation.type) {
    case "fa1.2":
    case "fa2":
      return "Token Transfer";
    case "undelegation":
    case "delegation":
      return "Delegation";
    case "tez":
      return `${TEZ} Transfer`;
    case "stake":
      return "Stake";
    case "unstake":
      return "Unstake";
    case "finalize_unstake":
      return "Finalize Unstake";
    case "contract_origination":
    case "contract_call":
      throw new CustomError(`${operation.type} is not supported yet`);
  }
};

const ClearBatchConfirmationModal = ({ sender }: { sender: Account }) => {
  const clearBatch = useClearBatch();

  return (
    <ConfirmationModal
      buttonLabel="Delete Batch"
      description="Are you sure you want to remove all transactions from the batch?"
      onSubmit={() => clearBatch(sender)}
      title="Delete Batch"
    />
  );
};

const SUCCESSFUL_ESTIMATION_RESULT = {
  metadata: { operation_result: { status: "applied" } },
} as OperationContentsAndResult;

export const BatchView = ({ operations: accountOperations }: { operations: AccountOperations }) => {
  const { operations, sender } = accountOperations;
  const showFooter = operations.length > 9;

  const removeItem = useRemoveBatchItem();
  const { openWith } = useDynamicModalActions();
  const network = useSelectedNetwork();
  const [estimation, setEstimation] = useState<{
    operations: Operation[];
    results: OperationContentsAndResult[];
  }>({ operations, results: [] });

  // if we change operations list anyhow the estimation statuses become irrelevant
  const operationsEstimationResults =
    estimation.operations === operations ? estimation.results : [];

  const setOperationsEstimationResults = (results: OperationContentsAndResult[]) =>
    setEstimation({ operations, results });

  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const latestOperations = useRef(operations);
  latestOperations.current = operations;

  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  const openBatchSignPage = () =>
    handleAsyncAction(async () => {
      const operationsAtStart = operations;

      // clean statuses until we have actual estimation results
      setOperationsEstimationResults([]);

      try {
        const estimatedOperations = await estimate(accountOperations, network);

        if (!isMounted.current || latestOperations.current !== operationsAtStart) {
          throw new CustomError(BATCH_CHANGED_ERROR);
        }

        // if the estimation succeeds we set all operations' statuses to successful
        setOperationsEstimationResults(
          operationsAtStart.map(_ => SUCCESSFUL_ESTIMATION_RESULT)
        );

        return openWith(<SignPage initialOperations={estimatedOperations} />, { size: "xl" });
      } catch (error: any) {
        if (!isMounted.current || latestOperations.current !== operationsAtStart) {
          throw new CustomError(BATCH_CHANGED_ERROR);
        }

        // This exception contains per-operation info on its estimation status and errors if any
        // It's thrown if there were any errors during the estimation
        if (error instanceof TezosOperationError) {
          const operationStatuses = error.operationsWithResults;

          // on the first account operation taquito inserts
          // a reveal operation to the beginning of the batch
          // to keep the mapping correct we need to
          // remove it from the statuses array
          if (operationStatuses.length > operationsToBatchParams(accountOperations).length) {
            operationStatuses.shift();
          }
          setOperationsEstimationResults(operationStatuses);
        }
        throw error;
      }
    });

  const actionsBlock = (
    <RightHeader
      isLoading={isLoading}
      onSubmit={openBatchSignPage}
      operations={accountOperations}
    />
  );

  return (
    <div className="mbe-4 inline-full" data-testid={`batch-table-${sender.address.pkh}`}>
      <div
        className="flex justify-between rounded-t-lg p-[20px_23px_20px_30px]"
        data-testid="header"
        style={{
          background: accountIconGradient({
            top: "-10px",
            left: "-10px",
            account: sender,
            radius: "100px",
            opacity: "40",
            mainBackgroundColor: "var(--color-gray-800)",
          }),
        }}
      >
        <div className="flex items-center">
          <AccountSmallTile className="ps-0" account={sender} />
        </div>
        {actionsBlock}
      </div>
      <div
        className="flex flex-col bg-gray-900 px-7.5 py-5"
        style={{
          borderBottomLeftRadius: showFooter ? 0 : "8px",
          borderBottomRightRadius: showFooter ? 0 : "8px",
        }}
      >
        {operations.map((operation, index) => {
          const estimationResult = operationsEstimationResults.at(index);

          return (
            <div key={index} data-testid="operation">
              <div className="flex flex-col" style={{ height: estimationResult ? "80px" : "50px" }}>
                <div className="flex">
                  <OperationView operation={operation} />
                </div>

                <div className="
                  mbs-2 flex items-center justify-between inline-full
                ">
                  <div className="flex flex-col">
                    <div className="flex">
                      <OperationRecipient operation={operation} />
                    </div>
                    <OperationEstimationStatus estimationResult={estimationResult} />
                  </div>

                  <div className="flex self-end">
                    <p className="self-end text-sm text-gray-450">
                      {prettyOperationType(operation)}
                    </p>
                    <IconButton
                      className="ms-3 rounded-full inline-6"
                      aria-label="Remove"
                      disabled={isLoading}
                      onClick={() => removeItem(sender, index)}
                      size="xs"
                      variant="circle"
                    >
                      <TrashIcon className="stroke-gray-300" />
                    </IconButton>
                  </div>
                </div>
              </div>
              {index < operations.length - 1 && (
                <Separator
                  className="mbe-5"
                  style={{ marginTop: estimationResult ? "10px" : "20px" }}
                />
              )}
            </div>
          );
        })}
      </div>
      {showFooter && (
        <div
          className="
            flex justify-end rounded-[0_0_8px_8px] bg-gray-800
            p-[20px_23px_20px_30px] align-middle
          "
          data-testid="footer"
        >
          {actionsBlock}
        </div>
      )}
    </div>
  );
};
