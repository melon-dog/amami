import { parsePkh, prettyTezAmount } from "@amami/tezos";
import { type StakeOperation } from "@amami/tzkt";

import { memo } from "react";

import { Fee } from "./Fee";
import { OperationParties } from "./OperationParties";
import { OperationStatus } from "./OperationStatus";
import { OperationTileRow } from "./OperationTileRow";
import { TzktLink } from "./TzktLink";
import { BakerIcon } from "../../assets/icons";

export const StakeTile = memo(({ operation }: { operation: StakeOperation }) => {
  const amount = prettyTezAmount(String(operation.amount));

  return (
    <OperationTileRow
      details={
        <OperationParties
          from={parsePkh(operation.sender.address)}
          to={parsePkh(operation.baker.address)}
        />
      }
      fee={<Fee operation={operation} />}
      icon={<BakerIcon />}
      operation={operation}
      operationType="Stake"
      status={<OperationStatus {...operation} />}
      testId="operation-tile-stake"
      timestamp={operation.timestamp}
      title={
        <TzktLink counter={operation.counter} data-testid="title" hash={operation.hash}>
          <div className="flex items-center gap-1">
            <h2 className="text-sm text-text-muted">Stake:</h2>
            <p className="font-mono text-base font-medium">{amount}</p>
          </div>
        </TzktLink>
      }
    />
  );
});
