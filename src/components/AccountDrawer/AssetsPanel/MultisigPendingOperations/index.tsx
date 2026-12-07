import { type MultisigAccount } from "@amami/core";
import { useGetPendingMultisigOperations } from "@amami/state";

import { MultisigPendingOperation } from "./MultisigPendingOperation";

export const MultisigPendingOperations = ({ account }: { account: MultisigAccount }) => {
  const getPendingOperations = useGetPendingMultisigOperations();
  const pendingOperations = getPendingOperations(account);

  return (
    <div className="m-0 p-0">
      {pendingOperations.map(operation => (
        <MultisigPendingOperation key={operation.id} operation={operation} sender={account} />
      ))}
    </div>
  );
};
