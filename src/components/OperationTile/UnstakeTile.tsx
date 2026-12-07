import { parsePkh, prettyTezAmount } from "@amami/tezos";
import { type UnstakeOperation } from "@amami/tzkt";

import { memo } from "react";

import { Fee } from "./Fee";
import { InternalPrefix } from "./InternalPrefix";
import { OperationStatus } from "./OperationStatus";
import { OperationTypeWrapper } from "./OperationTypeWrapper";
import { Timestamp } from "./Timestamp";
import { TzktLink } from "./TzktLink";
import { BakerIcon } from "../../assets/icons";
import { AddressPill } from "../AddressPill/AddressPill";

export const UnstakeTile = memo(({ operation }: { operation: UnstakeOperation }) => {
  const amount = prettyTezAmount(String(operation.amount));

  return (
    <div className="flex flex-col inline-full" data-testid="operation-tile-unstake">
      <div className="mbe-2.5 flex justify-between">
        <div className="flex items-center justify-center">
          <BakerIcon className="me-2" />
          <InternalPrefix operation={operation} />
          <TzktLink
            className="me-2"
            counter={operation.counter}
            data-testid="title"
            hash={operation.hash}
          >
            <div className="flex items-center justify-center gap-1">
              <h2 className="text-base font-semibold">Unstake:</h2>
              <p>{amount}</p>
            </div>
          </TzktLink>
          <Fee operation={operation} />
        </div>
        <div className="flex self-end">
          <Timestamp timestamp={operation.timestamp} />
        </div>
      </div>
      <div>
        <div className="flex justify-between">
          <div className="flex gap-3.75">
            <div className="flex gap-1.5" data-testid="to">
              <p className="text-gray-450">From:</p>
              <AddressPill address={parsePkh(operation.baker.address)} />
            </div>

            <div className="flex gap-1.5" data-testid="from">
              <p className="text-gray-450">To:</p>
              <AddressPill address={parsePkh(operation.sender.address)} />
            </div>
          </div>
          <div className="flex items-center justify-center">
            <OperationTypeWrapper>Unstake</OperationTypeWrapper>
            <OperationStatus {...operation} />
          </div>
        </div>
      </div>
    </div>
  );
});
