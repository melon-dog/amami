import { OperationsList } from "./OperationsList";
import { PageContent } from "../../components/PageContent";
import { useAccountsFilter } from "../../components/useAccountsFilter";

export const OperationsView = () => {
  const { accountsFilter, selectedAccounts } = useAccountsFilter();

  return (
    <PageContent header={accountsFilter} scrollable={false}>
      <OperationsList accounts={selectedAccounts} />
    </PageContent>
  );
};
