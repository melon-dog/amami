import { type Address, formatPkh, truncateMiddle } from "@amami/tezos";
import { ACCOUNT_NAME_MAX_LENGTH, cn, useAddressKind } from "@amami/components";

import { AccountBalance } from "../AccountBalance";
import { AddressTileIcon } from "../AddressTile/AddressTileIcon";
import { truncateHash } from "../HashText";
import { ACCOUNT_SELECTOR_BALANCE_DECIMALS } from "./constants";

/** Compact account row shared by every account menu and address suggestion. */
export const AccountListRow = ({
  address,
  hideBalance,
  selected = false,
}: {
  address: Address;
  hideBalance?: boolean;
  selected?: boolean;
}) => {
  const addressKind = useAddressKind(address);
  const label = addressKind.label ?? undefined;
  const displayLabel = label
    ? truncateMiddle(label, ACCOUNT_NAME_MAX_LENGTH)
    : truncateHash(address.pkh);

  return (
    <span
      className="flex flex-1 items-center gap-2.5 min-inline-0"
      data-testid="account-list-row"
    >
      <AddressTileIcon addressKind={addressKind} size="xs" />
      <span className="flex flex-1 flex-col min-inline-0">
        {label ? (
          <span
            aria-level={3}
            className={cn(
              "truncate text-sm font-semibold",
              selected ? "text-primary" : "text-text"
            )}
            role="heading"
            title={label}
          >
            {displayLabel}
          </span>
        ) : (
          <span
            className={cn(
              "truncate font-mono text-xs",
              selected ? "text-primary" : "text-text"
            )}
            title={address.pkh}
          >
            {displayLabel}
          </span>
        )}
        {label && (
          <span
            className="truncate font-mono text-xs text-text-subtle"
            title={address.pkh}
          >
            {formatPkh(address.pkh, 6)}
          </span>
        )}
      </span>
      {!hideBalance && (
        <AccountBalance
          address={address.pkh}
          balanceDecimals={ACCOUNT_SELECTOR_BALANCE_DECIMALS}
          className="shrink-0 text-text"
          numberProps={{ className: "text-text" }}
          size="sm"
        />
      )}
    </span>
  );
};
