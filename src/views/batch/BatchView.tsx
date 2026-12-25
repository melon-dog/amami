import { type AccountOperations } from "@amami/core";
import { useRemoveBatchItem } from "@amami/state";

import { AccountGradientCard } from "../../components/AccountCard/AccountGradientCard";
import { BatchHeaderActions } from "./BatchHeaderActions";
import { BatchOperationRow } from "./BatchOperationRow";
import { useBatchSigning } from "./useBatchSigning";

export const BatchView = ({ operations: accountOperations }: { operations: AccountOperations }) => {
  const { operations, sender } = accountOperations;
  const showFooter = operations.length > 9;
  const removeItem = useRemoveBatchItem();
  const { estimationResults, isLoading, onSubmit } = useBatchSigning(accountOperations);

  const actionsBlock = (
    <BatchHeaderActions
      accountOperations={accountOperations}
      isLoading={isLoading}
      onSubmit={onSubmit}
    />
  );

  return (
    <div className="inline-full" data-testid={`batch-table-${sender.address.pkh}`}>
      <AccountGradientCard
        account={sender}
        footer={showFooter ? actionsBlock : undefined}
        footerTestId="footer"
        headerRight={actionsBlock}
        headerTestId="header"
      >
        <div className="flex flex-col px-4">
          {operations.map((operation, index) => (
            <BatchOperationRow
              estimationResult={estimationResults.at(index)}
              index={index}
              isLoading={isLoading}
              isLast={index === operations.length - 1}
              key={index}
              onRemove={removeItem}
              operation={operation}
              sender={sender}
            />
          ))}
        </div>
      </AccountGradientCard>
    </div>
  );
};
