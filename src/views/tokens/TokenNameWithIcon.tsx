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
    <div className="flex items-center">
      <p {...textProps} className={`
        me-1
        ${className ?? ""}
      `}>
        {tokenNameSafe(token)}
      </p>
      {isVerified && <VerifiedIcon />}
    </div>
  );
};
