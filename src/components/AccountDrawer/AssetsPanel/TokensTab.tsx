import { type Account, type FA12TokenBalance, type FA2TokenBalance } from "@amami/core";

import { AccountTokens } from "../../Tokens/AccountTokens";

export const TokensTab = ({
  account,
  tokens: tokensProp,
}: {
  account: Account;
  tokens?: (FA12TokenBalance | FA2TokenBalance)[];
}) => (
  <AccountTokens
    account={account}
    emptyStateSize="md"
    showAccountHeader={false}
    tokens={tokensProp}
  />
);
