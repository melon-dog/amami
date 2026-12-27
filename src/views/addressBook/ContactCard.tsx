import { useDynamicModalActions } from "@amami/components";
import { type Contact } from "@amami/core";
import { DeleteContactModal } from "../../components/DeleteContactModal";
import { ProfileCard } from "../../components/ProfileCard/ProfileCard";
import { RenameRemoveMenu } from "../../components/RenameRemoveMenu";
import { SendButton } from "../../components/SendButton";
import { FormPage } from "../../components/SendFlow/Tez/FormPage";
import { UpsertContactModal } from "../../components/UpsertContactModal";

export const ContactCard = ({ contact }: { contact: Contact }) => {
  const { openWith } = useDynamicModalActions();

  return (
    <ProfileCard
      name={contact.name}
      pkh={contact.pkh}
      rightElement={
        <>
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
        </>
      }
    />
  );
};