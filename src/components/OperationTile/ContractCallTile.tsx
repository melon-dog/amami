import { type TransactionOperation } from "@amami/tzkt";

import { Fee } from "./Fee";
import { OperationParties } from "./OperationParties";
import { OperationStatus } from "./OperationStatus";
import { OperationTileRow } from "./OperationTileRow";
import { TzktLink } from "./TzktLink";
import { ContractIcon } from "../../assets/icons";

export const ContractCallTile = ({ operation }: { operation: TransactionOperation }) => (
  <OperationTileRow
    details={<OperationParties from={operation.sender} to={operation.target} />}
    fee={<Fee operation={operation} />}
    icon={<ContractIcon />}
    operation={operation}
    operationType="Contract Call"
    status={<OperationStatus {...operation} />}
    testId="operation-tile-contract-call"
    timestamp={operation.timestamp}
    title={
      <TzktLink counter={operation.counter} data-testid="title" hash={operation.hash}>
        <h2 className="text-base font-semibold">
          Contract Call: {operation.parameter?.entrypoint}
        </h2>
      </TzktLink>
    }
  />
);
