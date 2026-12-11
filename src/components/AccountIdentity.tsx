import { type Account } from "@amami/core";
import { formatPkh } from "@amami/tezos";

import { type ReactNode } from "react";

import { AccountTileIcon } from "./AccountTile/AccountTileIcon";

/** Account avatar, name and address, shared by the account headers. */
export const AccountIdentity = ({
  account,
  children,
}: {
  account: Account;
  children?: ReactNode;
}) => (
  <>
    <AccountTileIcon account={account} size="lg" />
    <div className="flex flex-1 justify-between min-inline-0">
      <div className="ms-4 min-inline-0" data-testid="account-identifier">
        <h2 className="mbe-1 truncate text-base font-semibold">{account.label}</h2>
        <p className="text-sm text-gray-300">{formatPkh(account.address.pkh)}</p>
      </div>
      {children}
    </div>
  </>
);
