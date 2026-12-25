import { type Account } from "@amami/core";
import { Menu } from "@amami/components";

import { AccountMenuContent } from "./AccountMenuContent";

export const AccountListDisplay = ({
  accounts,
  onSelect,
}: {
  accounts: Account[];
  onSelect: (account: Account) => void;
}) => (
  <Menu.Positioner>
    <AccountMenuContent accounts={accounts} onSelect={onSelect} />
  </Menu.Positioner>
);
