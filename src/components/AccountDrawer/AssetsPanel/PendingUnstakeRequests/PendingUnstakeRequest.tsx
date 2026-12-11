import { type ComponentProps } from "react";
import { useGetFirstFinalizableCycle, useSelectedNetwork } from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";
import { type RawTzktUnstakeRequest } from "@amami/tzkt";

import { HourglassIcon } from "../../../../assets/icons";
import { PrettyNumber } from "../../../PrettyNumber";
import { safeExternalHref } from "../../../../utils/safe-external-href";

/**
 * @param account - account to display the pending unstake request for
 * @param request - the unstake request to display (it should not be finalizable yet)
 */
// TODO: test
export const PendingUnstakeRequest = ({
  request,
  ...props
}: { request: Omit<RawTzktUnstakeRequest, "staker"> } & ComponentProps<"div">) => {
  const firstFinalizableCycle = useGetFirstFinalizableCycle()(request.cycle);
  const { tzktExplorerUrl } = useSelectedNetwork();

  return (
    <div {...props} className="
      flex justify-between rounded-lg bg-gray-700 p-3.75
    ">
      <div className="flex flex-col gap-2">
        <PrettyNumber number={prettyTezAmount(request.amount)} size="md" />
        <div className="inline text-gray-450">
          <p className="inline text-sm">Requested in </p>
          <h2 className="inline text-sm font-semibold">cycle {request.cycle}</h2>
        </div>
      </div>
      <div className="flex flex-col-reverse">
        <div className="flex items-center justify-center gap-1">
          <p className="text-sm text-gray-300">
            Ready to be finalized in cycle{" "}
            <a
              href={safeExternalHref(`${tzktExplorerUrl}/cycles`)}
              rel="noopener noreferrer"
              target="_blank"
            >
              {firstFinalizableCycle}
            </a>
          </p>
          <HourglassIcon className="stroke-orange" />
        </div>
      </div>
    </div>
  );
};
