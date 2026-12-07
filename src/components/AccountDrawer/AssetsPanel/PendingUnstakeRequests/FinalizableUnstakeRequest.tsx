import { type ComponentProps } from "react";
import { Button, useDynamicModalActions } from "@amami/components";
import { type ImplicitAccount, estimate, makeAccountOperations } from "@amami/core";
import {
  useAccountTotalFinalizableUnstakeAmount,
  useAsyncActionHandler,
  useSelectedNetwork,
} from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";

import { PrettyNumber } from "../../../PrettyNumber";
import { SignPage } from "../../../SendFlow/FinalizeUnstake/SignPage";

/**
 * Component that displays a consolidated finalizable unstake request for an account
 *
 * If there are no finalizable unstake requests, it returns null
 *
 * @param account - account to display the finalizable unstake request for
 */
// TODO: test
export const FinalizableUnstakeRequest = ({
  account,
  ...props
}: { account: ImplicitAccount } & ComponentProps<"div">) => {
  const { openWith } = useDynamicModalActions();
  const { handleAsyncAction, isLoading } = useAsyncActionHandler();
  const network = useSelectedNetwork();
  const totalFinalizableAmount = useAccountTotalFinalizableUnstakeAmount(account.address.pkh);

  if (totalFinalizableAmount.eq(0)) {
    return null;
  }

  const onFinalize = () =>
    handleAsyncAction(async () => {
      const accountOperations = makeAccountOperations(account, account, [
        { type: "finalize_unstake", sender: account.address },
      ]);
      const estimatedOperations = await estimate(accountOperations, network);

      return openWith(
        <SignPage
          data={{ finalizableAmount: totalFinalizableAmount }}
          mode="single"
          operations={estimatedOperations}
        />
      );
    });

  return (
    <div {...props} className="
      flex justify-between rounded-lg bg-gray-700 p-3.75
    ">
      <div className="flex flex-col gap-2">
        <PrettyNumber number={prettyTezAmount(totalFinalizableAmount)} size="md" />
        <div className="inline text-gray-450">
          <p className="inline text-sm">Ready to be finalized</p>
        </div>
      </div>
      <div className="flex items-center justify-center">
        <Button loading={isLoading} onClick={onFinalize}>
          Finalize
        </Button>
      </div>
    </div>
  );
};
