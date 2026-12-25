import { useDynamicModalActions } from "@amami/components";
import {
  type AccountOperations,
  type Operation,
  operationsToBatchParams,
} from "@amami/core";
import { useAsyncActionHandler, useSelectedNetwork } from "@amami/state";
import { CustomError } from "@amami/utils";

import type { OperationContentsAndResult } from "@taquito/rpc";
import { TezosOperationError } from "@taquito/taquito";
import { useEffect, useRef, useState } from "react";

import { useEstimateAccountOperations } from "../../hooks/useEstimateAccountOperations";
import { SignPage } from "../../components/SendFlow/Batch/SignPage";
import { useNativeMultisigRevealGuard } from "../../components/SendFlow/Multisig/useNativeMultisigRevealGuard";

const BATCH_CHANGED_ERROR =
  "The batch changed while it was being estimated. Please review it and try again.";

const SUCCESSFUL_ESTIMATION_RESULT = {
  metadata: { operation_result: { status: "applied" } },
} as OperationContentsAndResult;

export const useBatchSigning = (accountOperations: AccountOperations) => {
  const { operations, sender } = accountOperations;
  const { openWith } = useDynamicModalActions();
  const { canOperate } = useNativeMultisigRevealGuard();
  const network = useSelectedNetwork();
  const estimateWithKeyring = useEstimateAccountOperations();
  const [estimation, setEstimation] = useState<{
    operations: Operation[];
    results: OperationContentsAndResult[];
  }>({ operations, results: [] });

  // Any change to the operations list makes the estimation statuses obsolete.
  const estimationResults =
    estimation.operations === operations ? estimation.results : [];

  const setEstimationResults = (results: OperationContentsAndResult[]) =>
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

  const onSubmit = () =>
    handleAsyncAction(async () => {
      if (!(await canOperate(sender))) {
        return;
      }

      const operationsAtStart = operations;
      setEstimationResults([]);

      try {
        const estimatedOperations = await estimateWithKeyring(accountOperations, network);

        if (!isMounted.current || latestOperations.current !== operationsAtStart) {
          throw new CustomError(BATCH_CHANGED_ERROR);
        }

        setEstimationResults(
          operationsAtStart.map(() => SUCCESSFUL_ESTIMATION_RESULT)
        );

        return openWith(<SignPage initialOperations={estimatedOperations} />, { size: "md" });
      } catch (error: any) {
        if (!isMounted.current || latestOperations.current !== operationsAtStart) {
          throw new CustomError(BATCH_CHANGED_ERROR);
        }

        // TezosOperationError contains the per-operation estimation statuses.
        if (error instanceof TezosOperationError) {
          const operationStatuses = error.operationsWithResults;

          // On the first account operation Taquito prepends a reveal operation.
          if (operationStatuses.length > operationsToBatchParams(accountOperations).length) {
            operationStatuses.shift();
          }
          setEstimationResults(operationStatuses);
        }
        throw error;
      }
    });

  return { estimationResults, isLoading, onSubmit };
};
