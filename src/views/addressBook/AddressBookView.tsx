import { Button, useDynamicModalActions } from "@amami/components";
import { useSortedContacts } from "@amami/state";

import { ContactList } from "./ContactList";
import { AddContactIcon } from "../../assets/icons";
import { NoItems } from "../../components/NoItems";
import { UpsertContactModal } from "../../components/UpsertContactModal";

const AddContact = () => {
  const { openWith } = useDynamicModalActions();
  return (
    <Button
      className="my-4 cursor-pointer items-center justify-end"
      onClick={() => openWith(<UpsertContactModal />)}
      variant="CTAWithIcon"
    >
      <AddContactIcon stroke="currentcolor" />
      <p className="ms-1 text-sm">Add contact</p>
    </Button>
  );
};

export const AddressBookView = () => {
  const contacts = useSortedContacts();
  return (
    <div className="flex flex-col block-full">

      <div className="flex flex-row-reverse">
        <AddContact />
      </div>

      {contacts.length > 0 ? (
        <ContactList contacts={contacts} />
      ) : (
        <NoItems
          description="Your contacts will appear here..."
          size="lg"
          title="Your address book is empty"
        />
      )}
    </div>
  );
};
