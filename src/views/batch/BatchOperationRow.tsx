import { Button, cn } from "@amami/components";
import { type Account, type Operation } from "@amami/core";
import { TEZ } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import type { OperationContentsAndResult } from "@taquito/rpc";

import { OperationEstimationStatus } from "./OperationEstimationStatus";
import { OperationRecipient } from "../../components/OperationDetails/OperationRecipient";
import { OperationView } from "../../components/OperationDetails/OperationView";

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

export const BatchOperationRow = ({
  estimationResult,
  index,
  isLast,
  isLoading,
  operation,
  onRemove,
  sender,
}: {
  estimationResult: OperationContentsAndResult | undefined;
  index: number;
  isLast: boolean;
  isLoading: boolean;
  operation: Operation;
  onRemove: (sender: Account, index: number) => void;
  sender: Account;
}) => (
  <div
    className={cn(
      "flex items-center justify-between gap-4 py-4",
      !isLast && "border-be border-border"
    )}
    data-testid="operation"
  >
    <div className="
      flex flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 min-inline-0
    ">
      <OperationView operation={operation} />
      <div className="flex items-center min-inline-0">
        <OperationRecipient operation={operation} />
      </div>
      <p className="text-xs text-text-subtle">{prettyOperationType(operation)}</p>
      <OperationEstimationStatus estimationResult={estimationResult} />
    </div>

    <Button
      className="
        shrink-0 text-xs font-normal! text-text-subtle transition-colors
        hover:text-danger
      "
      disabled={isLoading}
      onClick={() => onRemove(sender, index)}
      variant="plain"
    >
      Delete
    </Button>
  </div>
);
