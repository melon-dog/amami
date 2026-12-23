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
import { type UpgradeState } from "../../StatefulAccounts/useUpgradeState";

export const ActionsTab = ({
  account,
  upgradeState,
  hasPendingMultisigOperations,
  hasPendingUnstakeRequests,
  showSetupPrompt,
}: {
  account: Account;
  upgradeState?: UpgradeState;
  hasPendingMultisigOperations: boolean;
  hasPendingUnstakeRequests: boolean;
  showSetupPrompt: boolean;
}) => (
  <>
    {upgradeState && account.type !== "multisig" && (
      <UpgradePendingCard account={account} status={upgradeState} />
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
