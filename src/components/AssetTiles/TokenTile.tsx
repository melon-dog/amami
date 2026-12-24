import { type ComponentProps } from "react";
import {
  type FA12TokenBalance,
  type FA2TokenBalance,
  tokenPrettyAmount,
  tokenSymbolSafe,
} from "@amami/core";
import { AspectRatio } from "@amami/components";

import { TokenIcon } from "../../assets/icons";
import { PrettyNumber } from "../PrettyNumber";

export const TokenTile = ({
  token,
  amount,
  compact = false,
  ...flexProps
}: {
  token: FA12TokenBalance | FA2TokenBalance;
  amount: string;
  compact?: boolean;
} & ComponentProps<"div">) => {
  const { contract } = token;

  const prettyAmount = tokenPrettyAmount(amount, token);
  const symbol = tokenSymbolSafe(token);
  return (
    <div
      data-testid="token-tile"
      {...flexProps}
      className={`
        flex items-center justify-start rounded-sm bg-surface-raised p-3.75
        ${compact ? "inline-full" : "inline-100"}
      `}
    >
      <div className="flex items-center">
        <AspectRatio className="me-3 block-7.5 inline-7.5" ratio={1}>
          <TokenIcon className="rounded-sm bg-surface-raised p-[6.25px]" contract={contract} />
        </AspectRatio>
      </div>
      <PrettyNumber number={prettyAmount} />
      <p className="ms-1 text-sm">{symbol}</p>
    </div>
  );
};
