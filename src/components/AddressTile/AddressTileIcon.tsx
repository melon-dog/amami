import { type AddressKind, Image } from "@amami/components";
import { useGetOwnedAccountSafe } from "@amami/state";

import { memo } from "react";

import { type AddressTileIconSize } from "./AddressTileIconSize";
import { ContactIcon, UnknownContactIcon } from "../../assets/icons";
import { AccountTileIcon } from "../AccountTile/AccountTileIcon";

const baseIconProps = {
  stroke: "var(--color-text-muted)",
  borderRadius: "4px",
  background: "var(--color-surface-muted)",
};

/**
 * Displays an icon for an address based on its kind.
 * Can be used with arbitrary addresses, not just accounts.
 * Though for accounts it'll reuse {@link AccountTileIcon}.
 *
 * @param addressKind - The address to display the icon for.
 * @param size - The size of the icon.
 */
export const AddressTileIcon = memo(
  ({ addressKind, size }: { addressKind: AddressKind; size: AddressTileIconSize }) => {
    const getAccount = useGetOwnedAccountSafe();
    const account = getAccount(addressKind.pkh);

    if (account) {
      return <AccountTileIcon account={account} size={size} />;
    }

    let sizeInPx;
    let padding;
    switch (size) {
      case "xs":
        sizeInPx = "24px";
        padding = "4px";
        break;
      case "sm":
        sizeInPx = "30px";
        padding = "5px";
        break;
      case "lg":
        sizeInPx = "48px";
        padding = "10px";
    }

    switch (addressKind.type) {
      case "contact":
        return (
          <ContactIcon
            {...baseIconProps}
            style={{
              padding: padding,
              width: sizeInPx,
              height: sizeInPx,
            }}
          />
        );

      case "unknown":
        return (
          <UnknownContactIcon
            {...baseIconProps}
            style={{
              padding: padding,
              width: sizeInPx,
              height: sizeInPx,
            }}
          />
        );

      case "baker":
        return (
          <Image
            data-testid="baker-icon"
            src={`https://services.tzkt.io/v1/avatars/${addressKind.pkh}`}
            style={{ height: sizeInPx }}
          />
        );

      case "secret_key":
      case "mnemonic":
      case "ledger":
      case "multisig":
      case "fa1.2":
      case "fa2":
        return null; // impossible state
    }
  }
);
