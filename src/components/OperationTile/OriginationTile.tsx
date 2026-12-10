import { CODE_HASH, TYPE_HASH } from "@amami/multisig";
import { type OriginationOperation } from "@amami/tzkt";

import { Fee } from "./Fee";
import { OperationParties } from "./OperationParties";
import { OperationStatus } from "./OperationStatus";
import { OperationTileRow } from "./OperationTileRow";
import { TzktLink } from "./TzktLink";
import { ContractIcon } from "../../assets/icons";

export const OriginationTile = ({ operation }: { operation: OriginationOperation }) => {
  const isMultisig =
    operation.originatedContract?.codeHash === CODE_HASH &&
    operation.originatedContract.typeHash === TYPE_HASH;

  const contractTitle = isMultisig ? "Multisig Account Created" : "Contract Origination";

  return (
    <OperationTileRow
      details={<OperationParties from={operation.sender} />}
      fee={<Fee operation={operation} />}
      icon={<ContractIcon />}
      operation={operation}
      operationType="Contract Origination"
      status={<OperationStatus {...operation} />}
      testId="operation-tile-origination"
      timestamp={operation.timestamp}
      title={
        <TzktLink counter={operation.counter} data-testid="title" hash={operation.hash}>
          <h2 className="text-base font-semibold">{contractTitle}</h2>
        </TzktLink>
      }
    />
  );
};
