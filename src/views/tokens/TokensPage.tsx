import { useHasTokens, useIsAssetsInitialized } from "@amami/state";

import { TokensSkeleton } from "./TokensSkeleton";
import { NoTokens } from "../../components/NoItems";
import { PageContent } from "../../components/PageContent";
import { AccountTokens } from "../../components/Tokens/AccountTokens";
import { useAccountsFilter } from "../../components/useAccountsFilter";

export const TokensPage = () => {
  const { accountsFilter, selectedAccounts } = useAccountsFilter({ exclusive: true });
  const isInitialized = useIsAssetsInitialized();
  const hasTokens = useHasTokens(selectedAccounts.map(account => account.address.pkh));

  return (
    <PageContent header={accountsFilter}>
      {isInitialized && !hasTokens ? (
        <NoTokens size="lg" />
      ) : isInitialized ? (
        selectedAccounts.map(account => (
          <AccountTokens key={account.address.pkh} account={account} />
        ))
      ) : (
        <TokensSkeleton count={selectedAccounts.length} />
      )}
    </PageContent>
  );
};
