import { useIsOwnedAddress } from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";
import {
  type DelegationOperation,
  type FinalizeUnstakeOperation,
  type OriginationOperation,
  type StakeOperation,
  type TransactionOperation,
  type UnstakeOperation,
} from "@amami/tzkt";

import { BigNumber } from "bignumber.js";
import { get } from "@amami/utils";
import { useContext } from "react";

import { OperationTileContext } from "./OperationTileContext";

const FEE_FIELDS = ["bakerFee", "storageFee", "allocationFee"];

export const Fee = ({
  operation,
}: {
  operation:
  | TransactionOperation
  | DelegationOperation
  | OriginationOperation
  | StakeOperation
  | UnstakeOperation
  | FinalizeUnstakeOperation;
}) => {
  const tileContext = useContext(OperationTileContext);
  const isOwned = useIsOwnedAddress();
  const isOutgoing = isOwned(operation.sender.address);

  if (tileContext.mode === "drawer") {
    return null;
  }

  // if the wallet holder paid the fee then we show it, otherwise there is no need to
  if (!isOutgoing) {
    return null;
  }

  const totalFee = FEE_FIELDS.reduce((acc, curr) => {
    if (curr in operation) {
      return acc.plus(get(operation, curr) || 0);
    }

    return acc;
  }, BigNumber(0));

  if (totalFee.eq(0)) {
    return null;
  }

  return (
    <div className="flex items-center justify-center">
      <h2 className="me-1 text-base font-semibold text-text-subtle">Fee:</h2>
      <p className="font-mono text-text-muted" data-testid="fee">
        {prettyTezAmount(totalFee)}
      </p>
    </div>
  );
};
