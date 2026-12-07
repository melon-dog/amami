import { type Account, type FA12TokenBalance, type FA2TokenBalance } from "@amami/core";
import { useAccountTokens } from "@amami/state";

import { TokenList } from "./TokenList";

export const TokensTab = ({
  account,
  tokens: tokensProp,
}: {
  account: Account;
  tokens?: (FA12TokenBalance | FA2TokenBalance)[];
}) => {
  const accountTokens = useAccountTokens(account.address.pkh);
  const tokens = tokensProp ?? accountTokens;

  return <TokenList owner={account.address.pkh} tokens={tokens} />;
};
