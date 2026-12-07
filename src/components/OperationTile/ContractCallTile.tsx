import { type TransactionOperation } from "@amami/tzkt";

import { Fee } from "./Fee";
import { InternalPrefix } from "./InternalPrefix";
import { OperationStatus } from "./OperationStatus";
import { OperationTypeWrapper } from "./OperationTypeWrapper";
import { Timestamp } from "./Timestamp";
import { TzktLink } from "./TzktLink";
import { ContractIcon } from "../../assets/icons";
import { AddressPill } from "../AddressPill/AddressPill";

export const ContractCallTile = ({ operation }: { operation: TransactionOperation }) => (
  <div className="flex flex-col inline-full" data-testid="operation-tile-contract-call">
    <div className="mbe-2.5 flex justify-between">
      <div className="flex items-center justify-center">
        <ContractIcon className="me-2" />
        <InternalPrefix operation={operation} />
        <TzktLink
          className="me-2"
          counter={operation.counter}
          data-testid="title"
          hash={operation.hash}
        >
          <h2 className="text-base font-semibold">
            Contract Call: {operation.parameter?.entrypoint}
          </h2>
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
              <AddressPill address={operation.target} />
            </div>
          )}
          <div className="flex" data-testid="from">
            <p className="me-1.5 text-gray-450">From:</p>
            <AddressPill address={operation.sender} />
          </div>
        </div>
        <div className="flex items-center justify-center">
          <OperationTypeWrapper>Contract Call</OperationTypeWrapper>
          <OperationStatus {...operation} />
        </div>
      </div>
    </div>
  </div>
);
