import { AddAccountIcon, KeyIcon, WarningIcon } from "../../assets/icons";
import { AccountListActionButton } from "./AccountListActionButton";

export const AccountsListActions = ({
  onCreateMultisig,
  onOpenAddAccount,
  onOpenUpgrade,
  upgradableCount,
}: {
  onCreateMultisig: () => void;
  onOpenAddAccount: () => void;
  onOpenUpgrade: () => void;
  upgradableCount: number;
}) => (
  <div className="mbs-4 flex flex-col gap-2">
    {upgradableCount > 1 && (
      <AccountListActionButton
        description={`${upgradableCount} of your accounts have insecure signing keys.`}
        icon={
          <WarningIcon
            className="shrink-0 block-4 inline-4"
            stroke="currentcolor"
          />
        }
        label="Batch Upgrade"
        onClick={onOpenUpgrade}
        testId="upgrade-accounts-button"
        tone="warning"
      />
    )}
    <AccountListActionButton
      icon={
        <AddAccountIcon
          className="shrink-0 block-3.5 inline-3.5"
          stroke="currentcolor"
        />
      }
      label="Add Account"
      onClick={onOpenAddAccount}
    />
    <AccountListActionButton
      icon={
        <KeyIcon
          className="shrink-0 block-3.5 inline-3.5"
          stroke="currentcolor"
        />
      }
      label="Create New Multisig"
      onClick={onCreateMultisig}
    />
  </div>
);
