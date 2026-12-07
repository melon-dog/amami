import { type Contact } from "@amami/core";

import { ContactCard } from "./ContactCard";

export const ContactList = ({ contacts }: { contacts: Contact[] }) => (
  <div className="flex flex-col gap-4">
    {contacts.map(contact => (
      <ContactCard contact={contact} key={contact.pkh} />
    ))}
  </div>
);
