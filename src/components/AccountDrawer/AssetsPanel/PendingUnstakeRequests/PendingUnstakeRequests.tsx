import { type ComponentProps } from "react";
import { type ImplicitAccount } from "@amami/core";
import {
  useAccountPendingUnstakeRequests,
  useAccountTotalFinalizableUnstakeAmount,
} from "@amami/state";

import { FinalizableUnstakeRequest } from "./FinalizableUnstakeRequest";
import { PendingUnstakeRequest } from "./PendingUnstakeRequest";

/**
 * Component that displays the pending unstake requests for an account
 * It combines all finalizable requests into one and displays them as a single request at the top
 *
 * If there are no pending unstake requests, it returns null
 *
 * @param account - account to display the pending unstake requests for
 */
//TODO: test
export const PendingUnstakeRequests = ({
  account,
  ...props
}: { account: ImplicitAccount } & ComponentProps<"div">) => {
  const pendingUnstakeRequests = useAccountPendingUnstakeRequests(account.address.pkh);
  const totalFinalizableAmount = useAccountTotalFinalizableUnstakeAmount(account.address.pkh);

  const totalOperationsCount =
    pendingUnstakeRequests.length + (totalFinalizableAmount.eq(0) ? 0 : 1);

  if (!totalOperationsCount) {
    return null;
  }

  return (
    <div {...props} className="
      flex flex-col gap-5 rounded-lg bg-gray-800 p-3.75 inline-full
    ">
      <div className="flex justify-between">
        <h2 className="text-sm font-semibold">Pending Unstake</h2>
        <p className="text-sm text-gray-400">{totalOperationsCount}</p>
      </div>
      <div className="flex flex-col gap-2.5">
        <FinalizableUnstakeRequest account={account} />
        {pendingUnstakeRequests.map(request => (
          <PendingUnstakeRequest key={request.cycle} request={request} />
        ))}
      </div>
    </div>
  );
};
