import { Button, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { type TzktAlias } from "@amami/tzkt";

import { FormPage } from "./FormPage";
import { WarningIcon } from "../../../assets/icons";

export const ChangeDelegateNoticeModal = ({
  account,
  delegate,
}: {
  account: Account;
  delegate: TzktAlias;
}) => {
  const { openWith } = useDynamicModalActions();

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
              Changing the baker will automatically unstake all the existing staked balance. This
              balance will be finalizable after 4 cycles.
            </p>

            <Button
              className="inline-full"
              onClick={() =>
                openWith(
                  <FormPage
                    form={{
                      baker: delegate.address,
                      sender: account.address.pkh,
                    }}
                    sender={account}
                  />
                )
              }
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
