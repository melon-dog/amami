import { type Contact } from "@amami/core";
import { parsePkh } from "@amami/tezos";
import { List, cn } from "@amami/components";

import { AccountListRow } from "../AccountSelector/AccountListRow";

export const Suggestions = ({
  contacts,
  hideBalance,
  onChange,
  placement = "bottom",
}: {
  contacts: Contact[];
  hideBalance: boolean;
  onChange: (name: string) => void;
  placement?: "bottom" | "top";
}) => {
  if (contacts.length === 0) {
    return null;
  }

  return (
    <List.Root
      className={cn(
        `
          absolute inset-s-0 z-2 list-none overflow-y-scroll rounded-lg border
          border-gray-500 bg-gray-700 p-0 pe-2 inline-full max-block-75
        `,
        placement === "top" ? "inset-be-full mbe-1" : "inset-bs-full mbs-1"
      )}
      data-testid="suggestions-list"
    >
      {contacts.map(contact => (
        <List.Item
          className="bg-gray-700 p-1.25 inline-full min-block-12"
          data-testid={`suggestion-${contact.pkh}`}
          key={contact.pkh}
          onMouseDown={() => {
            // onMouseDown is the only way for this to fire before the onBlur callback of the Input
            // https://stackoverflow.com/a/28963938/6797267
            onChange(contact.pkh);
          }}
        >
          <AccountListRow address={parsePkh(contact.pkh)} hideBalance={hideBalance} />
        </List.Item>
      ))}
    </List.Root>
  );
};
