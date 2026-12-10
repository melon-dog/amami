import {
  type OperationDestination,
  type Token,
  operationSign,
  thumbnailUri,
  tokenNameSafe,
  tokenPrettyAmount,
} from "@amami/core";
import { getIPFSurl } from "@amami/tezos";
import { type TokenTransferOperation } from "@amami/tzkt";
import { AspectRatio, Image } from "@amami/components";

import { operationColor } from "./operationColor";
import { TzktLink } from "./TzktLink";
import { Tooltip } from "../ui/tooltip";

const NFT_TOOLTIP_CONTENT_PROPS = {
  padding: "8px",
  background: "var(--color-gray-700)",
  border: "1px solid",
  borderColor: "var(--color-gray-500)",
  borderRadius: "8px",
};

export const TokenTransferTitle = ({
  operationDestination,
  token,
  tokenTransfer,
}: {
  operationDestination: OperationDestination;
  token: Token;
  tokenTransfer: TokenTransferOperation;
}) => {
  const isNFT = token.type === "nft";
  const titleColor = operationColor(operationDestination);
  const tokenAmount = tokenPrettyAmount(tokenTransfer.amount, token, { showSymbol: true });

  const title = (
    <TzktLink
      data-testid="title"
      migrationId={tokenTransfer.migrationId}
      originationId={tokenTransfer.originationId}
      style={{ color: isNFT ? "white" : titleColor }}
      transactionId={tokenTransfer.transactionId}
    >
      <p className="inline text-base font-medium" style={{ color: titleColor }}>
        {operationSign(operationDestination)}
        {tokenAmount}
      </p>
      {isNFT && <p className="inline text-sm font-medium"> {tokenNameSafe(token)}</p>}
    </TzktLink>
  );

  if (!isNFT) {
    return title;
  }

  return (
    <Tooltip
      content={
        <AspectRatio className="block-42.5 inline-42.5" ratio={1}>
          <Image src={getIPFSurl(thumbnailUri(token))} />
        </AspectRatio>
      }
      contentProps={NFT_TOOLTIP_CONTENT_PROPS}
      openDelay={300}
    >
      {title}
    </Tooltip>
  );
};
