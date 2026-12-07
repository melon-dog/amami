import { type LedgerAccount, type MnemonicAccount } from "@amami/core";
import { Dialog } from "@amami/components";

import { SlashIcon } from "../../../assets/icons";
import { CircleIcon } from "../../CircleIcon";

/**
 * Shows account's derivation information
 *
 * @param account -
 */
export const InfoModal = ({ account }: { account: LedgerAccount | MnemonicAccount }) => {
  const values = [
    {
      title: "Template",
      content: account.derivationPathTemplate,
    },
    {
      title: "Path",
      content: account.derivationPath,
    },
    {
      title: "Type (Curve)",
      content: account.curve,
    },
  ];

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header>
          <CircleIcon icon={<SlashIcon />} size="48px" />
          <div className="mbe-2 flex items-center justify-center">
            <h2 className="mbs-4 font-semibold">Derivation Info</h2>
          </div>
          <Dialog.CloseTrigger aria-label="Close" />
        </Dialog.Header>
        <Dialog.Body>
          {values.map(({ title, content }) => {
            if (!content) {
              return null;
            }
            return (
              <div className="mbs-6" key={content}>
                <h2 className="text-base font-semibold">{title}</h2>
                <div className="
                  mbs-3 flex items-center justify-start rounded-sm bg-gray-800
                  p-3.75
                ">
                  <p className="text-sm">{content}</p>
                </div>
              </div>
            );
          })}
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
