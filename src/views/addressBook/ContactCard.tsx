import { useDynamicModalActions } from "@amami/components";
import { type Contact } from "@amami/core";
import { parsePkh } from "@amami/tezos";

import { CopyableAddress } from "../../components/CopyableText";
import { DeleteContactModal } from "../../components/DeleteContactModal";
import { Identicon } from "../../components/Identicon";
import { RenameRemoveMenu } from "../../components/RenameRemoveMenu";
import { SendButton } from "../../components/SendButton";
import { FormPage } from "../../components/SendFlow/Tez/FormPage";
import { UpsertContactModal } from "../../components/UpsertContactModal";

export const ContactCard = ({ contact }: { contact: Contact }) => {
  const { openWith } = useDynamicModalActions();

  return (
    <div
      className="
        relative z-2 flex flex-col overflow-hidden rounded-lg bg-card/90 p-4
        shadow-xs outline-0 -outline-offset-1 outline-primary/50
        hover:bg-card/95 hover:outline-1
      "
      data-testid="contact-row"
    >
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute inset-s-0 inset-bs-0 z-0 overflow-hidden
          rounded-lg block-32 inline-32
        "
        style={{
          filter: "blur(20px)",
          maskImage: "radial-gradient(circle at 0% 0%, black 0%, transparent 70%)",
          opacity: 0.4,
        }}
      >
        <Identicon address={parsePkh(contact.pkh)} identiconSize={96} stretch />
      </div>
      <div className="relative z-10 flex items-center gap-3 min-inline-0">
        <Identicon address={parsePkh(contact.pkh)} identiconSize={48} />
        <div className="
          flex flex-1 items-center justify-between gap-3 min-inline-0
        ">
          <div className="min-inline-0" data-testid="contact-row-name">
            <h2 className="truncate text-sm font-semibold">{contact.name}</h2>
            <div className="
              min-inline-0
              [&_p]:break-all
            " data-testid="contact-row-pkh">
              <CopyableAddress
                copyIconSize={16}
                formatAddress={false}
                pkh={contact.pkh}
                textClassName="font-mono text-xs text-text-subtle"
                truncateLength={contact.pkh.length}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-4">
            <SendButton
              onClick={() =>
                openWith(
                  <FormPage
                    form={{
                      sender: "",
                      recipient: contact.pkh,
                      prettyAmount: "",
                    }}
                  />
                )
              }
            />
            <RenameRemoveMenu
              onRemove={() => openWith(<DeleteContactModal contact={contact} />)}
              onRename={() => openWith(<UpsertContactModal contact={contact} />)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};