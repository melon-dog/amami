import { Button, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { useGetAccountStakedBalance } from "@amami/state";

import { FormPage } from "./FormPage";
import { WarningIcon } from "../../../assets/icons";
import { NoticeSteps } from "../NoticeSteps";
// TODO: test
export const NoticeModal = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const stakedBalance = useGetAccountStakedBalance(account.address.pkh);

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.CloseTrigger aria-label="Close" />
          <div className="flex flex-col items-center justify-center gap-4">
            <WarningIcon className="stroke-gray-450 block-6 inline-6" strokeWidth="3" />
            <h2 className="font-semibold">Important Notice</h2>
          </div>
        </Dialog.Header>
        <Dialog.Body>
          <div className="flex flex-col items-center justify-center gap-8">
            <p className="mbs-2.5 text-center text-sm text-gray-400 inline-85">
              After submitting an unstake, the chosen amount will become finalizable after 4 cycles
              (~10 days). Then, you will need to finalize unstaked balances in order to make them
              spendable.
            </p>

            <NoticeSteps steps={["unstake", "finalize"]} />

            <Button
              className="inline-full"
              onClick={() => openWith(<FormPage sender={account} stakedBalance={stakedBalance} />)}
              size="lg"
            >
              I understand
            </Button>
          </div>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
