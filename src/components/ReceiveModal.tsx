import { useGetOwnedAccountSafe } from "@amami/state";
import { parsePkh } from "@amami/tezos";
import { Dialog } from "@amami/components";

import { type FC } from "react";
import qrcodeGenerator from "qrcode-generator";

import { AddressPill } from "./AddressPill/AddressPill";
import { FormPageHeader } from "./SendFlow/FormPageHeader";

export const ReceiveModal: FC<{
  pkh: string;
}> = ({ pkh }) => {
  const getOwnedAccount = useGetOwnedAccountSafe();
  const account = getOwnedAccount(pkh);
  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <FormPageHeader
          subTitle="You can receive tez or other digital assets by scanning or sharing this QR code"
          title="Receive"
        />
        <Dialog.Body>
          <div className="flex flex-col items-center justify-between">
            <div className="rounded-lg bg-white p-2">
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
          </div>
        </Dialog.Body>

        <Dialog.Footer>
          <div className="inline-full">
            {account && <h2 className="my-2 text-center font-semibold">{account.label}</h2>}
            <div className="flex justify-center inline-full">
              <AddressPill address={parsePkh(pkh)} mode="no_icons" />
            </div>
          </div>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
