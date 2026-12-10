import { type ComponentProps } from "react";
import { type FA12TokenBalance, type FA2TokenBalance, tokenNameSafe } from "@amami/core";
import { verifiedTokens } from "@amami/tezos";

import { VerifiedIcon } from "../../assets/icons";

export const TokenNameWithIcon = ({
  token,
  className,
  ...textProps
}: { token: FA12TokenBalance | FA2TokenBalance } & ComponentProps<"p">) => {
  const isVerified = verifiedTokens.includes(token.contract);
  return (
    <div className="flex min-inline-0 items-center">
      <p {...textProps} className={`
        me-1 min-inline-0 truncate
        ${className ?? ""}
      `}>
        {tokenNameSafe(token)}
      </p>
      {isVerified && <VerifiedIcon />}
    </div>
  );
};
