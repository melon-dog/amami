import { type DelegationOperation } from "@amami/tzkt";

import { Fee } from "./Fee";
import { OperationParties } from "./OperationParties";
import { OperationStatus } from "./OperationStatus";
import { OperationTileRow } from "./OperationTileRow";
import { TzktLink } from "./TzktLink";
import { BakerIcon } from "../../assets/icons";

export const DelegationTile = ({ operation }: { operation: DelegationOperation }) => {
  const operationType = operation.newDelegate ? "Delegate" : "Delegation Ended";

  return (
    <OperationTileRow
      details={<OperationParties from={operation.sender} to={operation.newDelegate} />}
      fee={<Fee operation={operation} />}
      icon={<BakerIcon />}
      operation={operation}
      operationType={operationType}
      status={<OperationStatus {...operation} />}
      testId="operation-tile-delegation"
      timestamp={operation.timestamp}
      title={
        <TzktLink counter={operation.counter} data-testid="title" hash={operation.hash}>
          <h2 className="text-base font-semibold">{operationType}</h2>
        </TzktLink>
      }
    />
  );
};
