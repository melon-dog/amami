import { Button, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";

import { FormPage } from "./FormPage";
import { NoticeIcon } from "../../../assets/icons";
import { NoticeSteps } from "../NoticeSteps";

export const NewDelegateNoticeModal = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.CloseTrigger aria-label="Close" />
          <div className="flex flex-col items-center justify-center gap-4">
            <NoticeIcon />
            <h2 className="font-semibold">Delegation</h2>
          </div>
        </Dialog.Header>
        <Dialog.Body>
          <div className="flex flex-col items-center justify-center gap-8">
            <p className="mbs-2.5 text-center text-sm text-gray-400 inline-85">
              Earn risk-free rewards by delegating to a Tezos baker. Delegated funds remain in your
              account, and you can always spend them at will.
            </p>

            <NoticeSteps steps={["delegate", "stake tez"]} />

            <Button
              className="inline-full"
              onClick={() => openWith(<FormPage sender={account} />)}
              size="lg"
            >
              Continue
            </Button>
          </div>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
