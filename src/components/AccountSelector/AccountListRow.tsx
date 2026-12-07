import { type Address } from "@amami/tezos";

import { AddressTile } from "../AddressTile/AddressTile";

export const AccountListRow = ({
  address,
  hideBalance,
}: {
  address: Address;
  hideBalance?: boolean;
}) => (
  <AddressTile
    expand
    className="
      cursor-pointer rounded-sm bg-gray-700! p-1.25! block-10
      hover:bg-gray-500!
    "
    address={address}
    hideBalance={hideBalance}
  />
);
