import { type OperationResponseInput } from "@tezos-x/octez.connect-wallet";
import { Dialog, Spinner } from "@amami/components";
import { WalletClient } from "@amami/state";
import { type Network } from "@amami/tezos";

import { useEffect, useRef, useState } from "react";

import { CheckmarkIcon, WarningIcon } from "../../../assets/icons";
import { OperationResultActions } from "../OperationResultActions";

type Status = "pending" | "success" | "error";

export const BeaconResultStep = ({
  appName,
  hash,
  network,
  response,
}: {
  appName: string;
  hash: string;
  network: Network;
  response: OperationResponseInput;
}) => {
  const [status, setStatus] = useState<Status>("pending");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) {
      return;
    }
    started.current = true;

    WalletClient.respond(response)
      .then(() => setStatus("success"))
      .catch(() => setStatus("error"));
  }, [response]);

  return (
    <Dialog.Positioner>
      <Dialog.Content className="py-5">
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Header className="text-center">
          <h2 className="font-semibold">Operation submitted</h2>
        </Dialog.Header>
        <Dialog.Body>
          <div
            className="mbs-2.5 flex flex-col items-center gap-3"
            data-testid="beacon-result-status"
          >
            {status === "pending" && (
              <>
                <Spinner className="text-gray-300" />
                <p className="text-center text-sm text-gray-400">Notifying {appName}…</p>
              </>
            )}
            {status === "success" && (
              <>
                <CheckmarkIcon className="block-6 inline-6" />
                <p className="text-center text-sm text-gray-400">
                  {appName === "the dApp"
                    ? "The dApp has been notified."
                    : `${appName} has been notified.`}
                </p>
              </>
            )}
            {status === "error" && (
              <>
                <WarningIcon className="block-6 inline-6" />
                <p className="text-center text-sm text-gray-400">
                  The transaction is already on-chain, but {appName} was not notified. Do not
                  retry it from {appName}; it could be sent twice.
                </p>
              </>
            )}
          </div>
        </Dialog.Body>
        <OperationResultActions hash={hash} network={network} />
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
