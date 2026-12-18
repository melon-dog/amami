import { useIsBlockFinalised } from "@amami/state";
import { BLOCK_TIME, type Network, hasIndexer } from "@amami/tezos";
import { type TzktOperationStatus, getOperationsByHash } from "@amami/tzkt";
import { useReactQueryErrorHandler } from "@amami/data-polling";
import { useQuery } from "@tanstack/react-query";

const isTzktOperationStatus = (value: unknown): value is TzktOperationStatus =>
  value === "applied" || value === "failed" || value === "backtracked" || value === "skipped";

type OperationStatusEntry = {
  level: number;
  status: TzktOperationStatus;
};

export type OperationProgressState =
  | "waiting"
  | "included"
  | "confirmed"
  | "failed"
  | "unavailable";

export const getOperationProgressState = (
  operations: OperationStatusEntry[] | undefined,
  isFinalised: boolean | null,
  hasError: boolean
): OperationProgressState => {
  if (hasError && (!operations || operations.length === 0)) {
    return "unavailable";
  }

  if (!operations?.length) {
    return "waiting";
  }

  if (operations.some(operation => operation.status !== "applied")) {
    return "failed";
  }

  return isFinalised ? "confirmed" : "included";
};

export const useOperationProgress = (hash: string, network: Network) => {
  const query = useQuery({
    queryKey: ["operationProgress", network.tzktApiUrl, hash],
    queryFn: async (): Promise<OperationStatusEntry[]> => {
      const operations = await getOperationsByHash(hash, network);

      return operations.map(operation => {
        if (
          !("level" in operation) ||
          !("status" in operation) ||
          typeof operation.level !== "number" ||
          !Number.isInteger(operation.level) ||
          !isTzktOperationStatus(operation.status)
        ) {
          throw new Error("TzKT returned an invalid operation status response.");
        }

        return { level: operation.level, status: operation.status };
      });
    },
    refetchInterval: BLOCK_TIME,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    retry: false,
    enabled: hasIndexer(network),
  });
  const operationLevel = query.data?.[0]?.level ?? 0;
  const isFinalised = useIsBlockFinalised(operationLevel);
  const handleError = useReactQueryErrorHandler();

  handleError(query.error);

  return {
    state: hasIndexer(network)
      ? getOperationProgressState(query.data, isFinalised, query.isError)
      : "unavailable",
  };
};
