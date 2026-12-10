import { operationSign } from "@amami/core";
import { useGetOperationDestination } from "@amami/state";
import { parsePkh, prettyTezAmount } from "@amami/tezos";
import { type TransactionOperation } from "@amami/tzkt";

import { Fee } from "./Fee";
import { OperationParties } from "./OperationParties";
import { OperationStatus } from "./OperationStatus";
import { OperationTileRow } from "./OperationTileRow";
import { operationColor } from "./operationColor";
import { TzktLink } from "./TzktLink";
import { TransactionDirectionIcon } from "./TransactionDirectionIcon";

export const TransactionTile = ({ operation }: { operation: TransactionOperation }) => {
  const operationDestination = useGetOperationDestination(
    operation.sender.address,
    operation.target?.address
  );
  const amount = prettyTezAmount(String(operation.amount));
  const titleColor = operationColor(operationDestination);
  const sign = operationSign(operationDestination);

  return (
    <OperationTileRow
      details={
        <OperationParties
          from={parsePkh(operation.sender.address)}
          to={operation.target && parsePkh(operation.target.address)}
        />
      }
      fee={<Fee operation={operation} />}
      icon={<TransactionDirectionIcon destination={operationDestination} />}
      operation={operation}
      operationType="Transaction"
      status={<OperationStatus {...operation} />}
      testId="operation-tile-transaction"
      timestamp={operation.timestamp}
      title={
        <TzktLink
          counter={operation.counter}
          data-testid="title"
          hash={operation.hash}
          style={{ color: titleColor }}
        >
          <p className="font-mono text-base font-medium" style={{ color: titleColor }}>
            {sign} {amount}
          </p>
        </TzktLink>
      }
    />
  );
};
