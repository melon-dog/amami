import { Button, useDynamicModalActions } from "@amami/components";
import { type Account, type AccountOperations } from "@amami/core";
import { useClearBatch } from "@amami/state";

import { ConfirmationModal } from "../../components/ConfirmationModal";
import { headerText } from "../../components/SendFlow/SignPageHeader";
import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
} from "../../components/SendFlow/Multisig/useNativeMultisigRevealGuard";

const ClearBatchConfirmationModal = ({ sender }: { sender: Account }) => {
  const clearBatch = useClearBatch();

  return (
    <ConfirmationModal
      buttonLabel="Delete Batch"
      description="Are you sure you want to remove all transactions from the batch?"
      onSubmit={() => clearBatch(sender)}
      title="Delete Batch"
    />
  );
};

export const BatchHeaderActions = ({
  accountOperations,
  isLoading,
  onSubmit,
}: {
  accountOperations: AccountOperations;
  isLoading: boolean;
  onSubmit: () => Promise<void>;
}) => {
  const { type: operationsType, sender, operations } = accountOperations;
  const { openWith } = useDynamicModalActions();
  const nativeNeedsProof = useNativeMultisigNeedsProof(sender);

  return (
    <div className="flex items-center gap-4" data-testid="right-header">
      <p className="text-sm text-text-muted">
        {`${operations.length} transaction${operations.length === 1 ? "" : "s"}`}
      </p>
      <Button
        disabled={nativeNeedsProof}
        loading={isLoading}
        onClick={onSubmit}
        title={nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined}
        variant="primary"
      >
        {headerText(operationsType, "batch")}
      </Button>
      <Button
        className="
          text-sm font-normal! text-text-muted transition-colors
          hover:text-danger
        "
        data-testid="remove-batch"
        disabled={isLoading}
        onClick={() =>
          openWith(<ClearBatchConfirmationModal sender={sender} />, {
            size: "sm",
          })
        }
        variant="plain"
      >
        Delete all
      </Button>
    </div>
  );
};
