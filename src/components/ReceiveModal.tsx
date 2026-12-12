import { useGetOwnedAccountSafe } from "@amami/state";
import { Dialog } from "@amami/components";

import { type FC } from "react";
import qrcodeGenerator from "qrcode-generator";

import { IncomingArrow } from "../assets/icons";
import { CopyableAddress } from "./CopyableText";

export const ReceiveModal: FC<{
  pkh: string;
}> = ({ pkh }) => {
  const getOwnedAccount = useGetOwnedAccountSafe();
  const account = getOwnedAccount(pkh);

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header className="flex items-center gap-3">
          <div className="
            flex shrink-0 items-center justify-center rounded-lg bg-gray-800
            block-11 inline-11
          ">
            <IncomingArrow />
          </div>
          <div className="flex-1 min-inline-0">
            <h2 className="font-semibold">Receive</h2>
            <p className="mbs-1 text-sm text-gray-400">
              Scan or share this QR code to receive tez or other digital assets
            </p>
          </div>
          <Dialog.CloseTrigger aria-label="Close" />
        </Dialog.Header>

        <Dialog.Body className="mbs-6 flex justify-center">
          <div className="rounded-lg bg-white p-3">
            <img
              alt="QR code"
              className="block-58 inline-58"
              src={(() => {
                const qr = qrcodeGenerator(0, "M");
                qr.addData(pkh);
                qr.make();
                return qr.createDataURL(8, 0);
              })()}
            />
          </div>
        </Dialog.Body>

        <Dialog.Footer className="pbs-6">
          {account && (
            <h2 className="mbe-2 text-center text-base font-semibold">{account.label}</h2>
          )}
          <div className="flex justify-center">
            <CopyableAddress formatAddress={false} pkh={pkh} textClassName="font-mono" />
          </div>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
