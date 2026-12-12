import { type LedgerAccount, type MnemonicAccount } from "@amami/core";
import { Dialog } from "@amami/components";

import { SlashIcon } from "../../../assets/icons";
import { DetailRow } from "../../DetailRow";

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
        <Dialog.Header className="flex items-center gap-3">
          <div className="
            flex shrink-0 items-center justify-center rounded-lg bg-gray-800
            block-11 inline-11
          ">
            <SlashIcon />
          </div>
          <div className="flex-1 min-inline-0">
            <h2 className="font-semibold">Derivation Info</h2>
            <p className="mbs-1 text-sm text-gray-400">
              Path used to derive this account
            </p>
          </div>
          <Dialog.CloseTrigger aria-label="Close" />
        </Dialog.Header>
        <Dialog.Body className="mbs-6">
          {values.map(({ title, content }) => {
            if (!content) {
              return null;
            }
            return (
              <DetailRow
                className="last:border-transparent"
                key={content}
                label={title}
                value={<span className="font-mono break-all">{content}</span>}
              />
            );
          })}
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
