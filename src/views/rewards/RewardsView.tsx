import { NoItems } from "../../components/NoItems";
import { PageContent } from "../../components/PageContent";
import { useAccountsFilter } from "../../components/useAccountsFilter";
import { AccountRewardsCard } from "./AccountRewardsCard";

export const RewardsView = () => {
  const { accountsFilter, filterByAccount, isFiltered, selectedAccounts } =
    useAccountsFilter({ exclusive: true });

  return (
    <PageContent header={accountsFilter}>
      {selectedAccounts.length === 0 ? (
        <NoItems
          description="Unhide an account to see its rewards..."
          size="lg"
          title="No rewards to show"
        />
      ) : (
        selectedAccounts.map(account => (
          <AccountRewardsCard
            account={account}
            isFiltered={isFiltered}
            key={account.address.pkh}
            onViewAll={filterByAccount}
          />
        ))
      )}
    </PageContent>
  );
};
