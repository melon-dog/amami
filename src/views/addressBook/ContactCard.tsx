import { useDynamicModalActions } from "@amami/components";
import { type Contact } from "@amami/core";
import { parsePkh } from "@amami/tezos";

import { contactIconGradient } from "../../components/AccountTile/AccountTile";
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
        flex items-center justify-between rounded-lg border border-solid
        border-gray-900 px-5.25 py-4
      "
      data-testid="contact-row"
      style={{
        background: contactIconGradient({
          pkh: contact.pkh,
          left: "-10px",
          top: "-10px",
          radius: "100px",
        }),
      }}
    >
      <div className="flex items-center min-inline-0" data-testid="contact-row-name">
        <Identicon address={parsePkh(contact.pkh)} identiconSize={30} />
        <div className="ms-3 me-4 shrink-0 inline-37.5">
          <p className="truncate font-semibold">{contact.name}</p>
        </div>
        <div className="
          min-inline-0
          [&_p]:truncate
        " data-testid="contact-row-pkh">
          <CopyableAddress copyIconSize={16} formatAddress={false} pkh={contact.pkh} />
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
  );
};
