import { type Account, type ImplicitAccount } from "@amami/core";

import { MultisigPendingOperations } from "./MultisigPendingOperations";
import { PendingUnstakeRequests } from "./PendingUnstakeRequests";

export const PendingTab = ({
  account,
  hasPendingMultisigOperations,
  hasPendingUnstakeRequests,
}: {
  account: Account;
  hasPendingMultisigOperations: boolean;
  hasPendingUnstakeRequests: boolean;
}) => (
  <>
    {hasPendingMultisigOperations && account.type === "multisig" && (
      <MultisigPendingOperations account={account} />
    )}
    {hasPendingUnstakeRequests && account.type !== "multisig" && (
      <PendingUnstakeRequests account={account as ImplicitAccount} />
    )}
  </>
);
