import { OperationsList } from "./OperationsList";
import { useAccountsFilter } from "../../components/useAccountsFilter";

export const OperationsView = () => {
  const { accountsFilter, selectedAccounts } = useAccountsFilter();

  return (
    <div className="flex flex-col block-full">
      {accountsFilter}
      <OperationsList accounts={selectedAccounts} />
    </div>
  );
};
