import { parsePkh, prettyTezAmount } from "@amami/tezos";
import { type FinalizeUnstakeOperation } from "@amami/tzkt";

import { memo } from "react";

import { Fee } from "./Fee";
import { OperationParties } from "./OperationParties";
import { OperationStatus } from "./OperationStatus";
import { OperationTileRow } from "./OperationTileRow";
import { TzktLink } from "./TzktLink";
import { BakerIcon } from "../../assets/icons";

export const FinalizeUnstakeTile = memo(
  ({ operation }: { operation: FinalizeUnstakeOperation }) => {
    const amount = prettyTezAmount(String(operation.amount));

    return (
      <OperationTileRow
        details={<OperationParties to={parsePkh(operation.sender.address)} />}
        fee={<Fee operation={operation} />}
        icon={<BakerIcon />}
        operation={operation}
        operationType="Finalize Unstake"
        status={<OperationStatus {...operation} />}
        testId="operation-tile-finalize-unstake"
        timestamp={operation.timestamp}
        title={
          <TzktLink counter={operation.counter} data-testid="title" hash={operation.hash}>
            <div className="flex items-center gap-1">
              <h2 className="text-sm text-text-muted">Finalize Unstake:</h2>
              <p className="font-mono text-base font-medium">{amount}</p>
            </div>
          </TzktLink>
        }
      />
    );
  }
);
