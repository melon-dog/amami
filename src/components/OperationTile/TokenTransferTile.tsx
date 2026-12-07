import {
  type Token,
  operationSign,
  thumbnailUri,
  tokenNameSafe,
  tokenPrettyAmount,
} from "@amami/core";
import { useGetOperationDestination } from "@amami/state";
import { getIPFSurl } from "@amami/tezos";
import { type TokenTransferOperation, type TransactionOperation } from "@amami/tzkt";
import { AspectRatio, Image } from "@amami/components";

import { Fee } from "./Fee";
import { InternalPrefix } from "./InternalPrefix";
import { operationColor } from "./operationColor";
import { OperationStatus } from "./OperationStatus";
import { OperationTypeWrapper } from "./OperationTypeWrapper";
import { Timestamp } from "./Timestamp";
import { TransactionDirectionIcon } from "./TransactionDirectionIcon";
import { TzktLink } from "./TzktLink";
import { Tooltip } from "../ui/tooltip";
import { AddressPill } from "../AddressPill/AddressPill";

export const TokenTransferTile = ({
  operation,
  tokenTransfer,
  token,
}: {
  // externally originated token transfers
  // do not have a corresponding operation in the list
  // in fact, they might not even have a corresponding transaction
  // they might be initiated by a contract origination instead
  operation?: TransactionOperation;
  tokenTransfer: TokenTransferOperation;
  token: Token;
}) => {
  const rawAmount = tokenTransfer.amount;
  const operationDestination = useGetOperationDestination(
    tokenTransfer.from?.address,
    tokenTransfer.to?.address
  );
  const isNFT = token.type === "nft";
  const tokenAmount = tokenPrettyAmount(rawAmount, token, { showSymbol: true });
  const titleColor = operationColor(operationDestination);
  const underlineColor = isNFT ? "white" : titleColor;
  const sign = operationSign(operationDestination);

  const titleElement = isNFT ? (
    <Tooltip
      content={
        <AspectRatio className="block-42.5 inline-42.5" ratio={1}>
          <Image src={getIPFSurl(thumbnailUri(token))} />
        </AspectRatio>
      }
      contentProps={{
        padding: "8px",
        background: "var(--color-gray-700)",
        border: "1px solid",
        borderColor: "var(--color-gray-500)",
        borderRadius: "8px",
      }}
      openDelay={300}
    >
      <div className="flex items-center justify-center">
        <InternalPrefix operation={operation || tokenTransfer} />
        <TzktLink
          className="me-2"
          data-testid="title"
          migrationId={tokenTransfer.migrationId}
          originationId={tokenTransfer.originationId}
          style={{ color: underlineColor }}
          transactionId={tokenTransfer.transactionId}
        >
          <p className="inline font-semibold" style={{ color: titleColor }}>
            {sign}
            {tokenAmount}
          </p>
          <p className="inline font-semibold"> {tokenNameSafe(token)}</p>
        </TzktLink>
      </div>
    </Tooltip>
  ) : (
    <div className="flex items-center justify-center">
      <InternalPrefix operation={operation || tokenTransfer} />
      <TzktLink
        className="me-2"
        data-testid="title"
        migrationId={tokenTransfer.migrationId}
        originationId={tokenTransfer.originationId}
        style={{ color: underlineColor }}
        transactionId={tokenTransfer.transactionId}
      >
        <p className="inline font-semibold" style={{ color: titleColor }}>
          {sign}
          {tokenAmount}
        </p>
      </TzktLink>
    </div>
  );

  return (
    <div className="flex flex-col inline-full" data-testid="operation-tile-token-transfer">
      <div className="mbe-2.5 flex justify-between">
        <div className="flex items-center justify-center">
          <TransactionDirectionIcon className="me-2" destination={operationDestination} />
          {titleElement}
          {operation && <Fee operation={operation} />}
        </div>
        <div className="flex self-end">
          <Timestamp timestamp={tokenTransfer.timestamp} />
        </div>
      </div>
      <div>
        <div className="flex justify-between">
          <div className="flex">
            {tokenTransfer.to && (
              <div className="me-3.75 flex" data-testid="to">
                <p className="me-1.5 text-gray-450">To:</p>
                <AddressPill address={tokenTransfer.to} />
              </div>
            )}
            {tokenTransfer.from && (
              <div className="flex" data-testid="from">
                <p className="me-1.5 text-gray-450">From:</p>
                <AddressPill address={tokenTransfer.from} />
              </div>
            )}
          </div>
          <div className="flex items-center justify-center">
            <OperationTypeWrapper>Token Transfer</OperationTypeWrapper>
            <OperationStatus level={tokenTransfer.level} />
          </div>
        </div>
      </div>
    </div>
  );
};
