import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { OperationResultActions } from "./OperationResultActions";

export const SuccessStep = ({ hash }: { hash: string }) => {
  const network = useSelectedNetwork();

  return (
    <Dialog.Positioner>
      <Dialog.Content className="py-5">
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Header className="text-center">
          <h2 className="font-semibold">Operation Submitted</h2>
        </Dialog.Header>
        <Dialog.Body>
          <div className="mbs-2.5 flex justify-center">
            <p className="text-center text-sm" color="text.dark">
              You can follow this operation's progress in the Operations section. It may take up to
              30 seconds to appear.
            </p>
          </div>
        </Dialog.Body>
        <OperationResultActions hash={hash} network={network} />
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
