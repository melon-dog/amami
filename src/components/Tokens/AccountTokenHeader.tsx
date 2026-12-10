import { type Account } from "@amami/core";
import { formatPkh } from "@amami/tezos";

import { AccountBalance } from "../AccountBalance";
import { accountIconGradient } from "../AccountTile/AccountTile";
import { AccountTileIcon } from "../AccountTile/AccountTileIcon";

export const AccountTokenHeader = ({ account }: { account: Account }) => (
  <div
    className="flex items-center rounded-t-lg px-7.5 block-19.5"
    data-testid="header"
    style={{
      background: accountIconGradient({
        left: "-10px",
        top: "-10px",
        account,
        radius: "100px",
        mainBackgroundColor: "var(--color-gray-800)",
      }),
    }}
  >
    <AccountTileIcon account={account} size="lg" />

    <div className="flex flex-1 justify-between">
      <div className="ms-4" data-testid="account-identifier">
        <h2 className="mbe-1 text-base font-semibold">{account.label}</h2>
        <p className="text-sm text-gray-300">{formatPkh(account.address.pkh)}</p>
      </div>
      <div className="flex flex-col-reverse">
        <AccountBalance className="align-bottom" address={account.address.pkh} />
      </div>
    </div>
  </div>
);
