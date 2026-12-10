import { type ComponentProps } from "react";
import { type Account } from "@amami/core";
import { useAccountBalance } from "@amami/state";
import { formatPkh, prettyTezAmount } from "@amami/tezos";

import { AccountTileIcon } from "../../components/AccountTile/AccountTileIcon";

/**
 * Component used to display account info for batched transactions.
 *
 * Tile contains icon, account name, address and balance.
 *
 * @param account - Implicit or Multisig account.
 * @param flexProps - Flex properties to define component style.
 */
export const AccountSmallTile = ({
  account,
  ...flexProps
}: { account: Account } & ComponentProps<"div">) => {
  const balance = useAccountBalance(account.address.pkh);

  return (
    <div data-testid="account-small-tile" {...flexProps} className="
      flex cursor-pointer
    ">
      <AccountTileIcon account={account} size="sm" />
      <div className="ms-3 flex self-center block-5">
        <h2 className="me-2.5 text-sm font-semibold" data-testid="account-small-tile-label">
          {account.label}
        </h2>
        <p className="me-8.75 text-xs text-gray-300" data-testid="account-small-tile-pkh">
          {formatPkh(account.address.pkh)}
        </p>
        {balance && (
          <h2 className="font-mono text-sm font-semibold" data-testid="account-small-tile-balance">
            {prettyTezAmount(balance)}
          </h2>
        )}
      </div>
    </div>
  );
};
