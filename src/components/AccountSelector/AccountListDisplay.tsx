import { type Account } from "@amami/core";
import { Menu } from "@amami/components";

import { AccountListRow } from "./AccountListRow";

export const AccountListDisplay = ({
  accounts,
  onSelect,
}: {
  accounts: Account[];
  onSelect: (account: Account) => void;
}) => (
  <Menu.Positioner>
    <Menu.Content className="z-50 overflow-y-scroll p-0 pe-2 max-block-75">
      {accounts.map(account => (
        <Menu.Item
          className="bg-gray-700 p-1.25 inline-full min-block-12"

          key={account.address.pkh}
          aria-label={account.label}
          onClick={() => {
            onSelect(account);
          }}
          value={account.address.pkh}
        >
          <AccountListRow address={account.address} />
        </Menu.Item>
      ))}
    </Menu.Content>
  </Menu.Positioner>
);
