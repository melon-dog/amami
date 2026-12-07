import { operationSign } from "@amami/core";
import { useGetOperationDestination } from "@amami/state";
import { parsePkh, prettyTezAmount } from "@amami/tezos";
import { type TransactionOperation } from "@amami/tzkt";

import { Fee } from "./Fee";
import { InternalPrefix } from "./InternalPrefix";
import { operationColor } from "./operationColor";
import { OperationStatus } from "./OperationStatus";
import { OperationTypeWrapper } from "./OperationTypeWrapper";
import { Timestamp } from "./Timestamp";
import { TransactionDirectionIcon } from "./TransactionDirectionIcon";
import { TzktLink } from "./TzktLink";
import { AddressPill } from "../AddressPill/AddressPill";

export const TransactionTile = ({ operation }: { operation: TransactionOperation }) => {
  const operationDestination = useGetOperationDestination(
    operation.sender.address,
    operation.target?.address
  );
  const amount = prettyTezAmount(String(operation.amount));

  const titleColor = operationColor(operationDestination);
  const sign = operationSign(operationDestination);

  return (
    <div className="flex flex-col inline-full" data-testid="operation-tile-transaction">
      <div className="mbe-2.5 flex justify-between">
        <div className="flex items-center justify-center">
          <TransactionDirectionIcon className="me-2" destination={operationDestination} />
          <InternalPrefix operation={operation} />
          <TzktLink
            className="me-2"
            counter={operation.counter}
            data-testid="title"
            hash={operation.hash}
            style={{ color: titleColor }}
          >
            <p className="font-semibold" style={{ color: titleColor }}>
              {sign} {amount}
            </p>
          </TzktLink>
          <Fee operation={operation} />
        </div>
        <div className="flex self-end">
          <Timestamp timestamp={operation.timestamp} />
        </div>
      </div>
      <div>
        <div className="flex justify-between">
          <div className="flex">
            {operation.target && (
              <div className="me-3.75 flex" data-testid="to">
                <p className="me-1.5 text-gray-450">To:</p>
                <AddressPill address={parsePkh(operation.target.address)} />
              </div>
            )}

            <div className="flex" data-testid="from">
              <p className="me-1.5 text-gray-450">From:</p>
              <AddressPill address={parsePkh(operation.sender.address)} />
            </div>
          </div>
          <div className="flex items-center justify-center">
            <OperationTypeWrapper>Transaction</OperationTypeWrapper>
            <OperationStatus {...operation} />
          </div>
        </div>
      </div>
    </div>
  );
};
