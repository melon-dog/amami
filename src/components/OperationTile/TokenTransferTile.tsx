import { type Token } from "@amami/core";
import { useGetOperationDestination } from "@amami/state";
import { type TokenTransferOperation, type TransactionOperation } from "@amami/tzkt";

import { Fee } from "./Fee";
import { OperationParties } from "./OperationParties";
import { OperationStatus } from "./OperationStatus";
import { OperationTileRow } from "./OperationTileRow";
import { TransactionDirectionIcon } from "./TransactionDirectionIcon";
import { TokenTransferTitle } from "./TokenTransferTitle";

export const TokenTransferTile = ({
  operation,
  tokenTransfer,
  token,
}: {
  operation?: TransactionOperation;
  tokenTransfer: TokenTransferOperation;
  token: Token;
}) => {
  const operationDestination = useGetOperationDestination(
    tokenTransfer.from?.address,
    tokenTransfer.to?.address
  );
  return (
    <OperationTileRow
      details={<OperationParties from={tokenTransfer.from} to={tokenTransfer.to} />}
      fee={operation && <Fee operation={operation} />}
      icon={<TransactionDirectionIcon destination={operationDestination} />}
      operation={operation || tokenTransfer}
      operationType="Token Transfer"
      status={<OperationStatus level={tokenTransfer.level} />}
      testId="operation-tile-token-transfer"
      timestamp={tokenTransfer.timestamp}
      title={
        <TokenTransferTitle
          operationDestination={operationDestination}
          token={token}
          tokenTransfer={tokenTransfer}
        />
      }
    />
  );
};
