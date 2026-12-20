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
    <Menu.Content className="z-50 overflow-y-auto max-block-75 min-inline-40">
      {accounts.map(account => (
        <Menu.Item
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
