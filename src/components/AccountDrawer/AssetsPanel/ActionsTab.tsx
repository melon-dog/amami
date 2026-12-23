import {
  type Account,
  type ImplicitAccount,
  isNativeMultisigAccount,
} from "@amami/core";

import { MultisigPendingOperations } from "./MultisigPendingOperations";
import { NativeMultisigPendingOperations } from "./MultisigPendingOperations/NativeMultisigPendingOperations";
import { NativeMultisigSetupPrompt } from "./MultisigPendingOperations/NativeMultisigSetupPrompt";
import { PendingUnstakeRequests } from "./PendingUnstakeRequests";
import { UpgradePendingCard } from "../../StatefulAccounts/UpgradePendingCard";
import { type PendingUpgradeStatus } from "../../StatefulAccounts/usePendingUpgrade";

export const ActionsTab = ({
  account,
  pendingUpgrade,
  hasPendingMultisigOperations,
  hasPendingUnstakeRequests,
  showSetupPrompt,
}: {
  account: Account;
  pendingUpgrade?: PendingUpgradeStatus;
  hasPendingMultisigOperations: boolean;
  hasPendingUnstakeRequests: boolean;
  showSetupPrompt: boolean;
}) => (
  <>
    {pendingUpgrade && account.type !== "multisig" && (
      <UpgradePendingCard account={account} status={pendingUpgrade} />
    )}
    {isNativeMultisigAccount(account) && (
      <>
        {showSetupPrompt && <NativeMultisigSetupPrompt account={account} />}
        <NativeMultisigPendingOperations account={account} />
      </>
    )}
    {hasPendingMultisigOperations &&
      account.type === "multisig" &&
      !isNativeMultisigAccount(account) && (
        <MultisigPendingOperations account={account} />
      )}
    {hasPendingUnstakeRequests &&
      (account.type !== "multisig" || isNativeMultisigAccount(account)) && (
        <PendingUnstakeRequests account={account as ImplicitAccount} />
      )}
  </>
);
