import { useAddressKind } from "@amami/components";
import { type Account } from "@amami/core";
import { formatPkh } from "@amami/tezos";

import { memo } from "react";

import { AccountTileBalances } from "./AccountTileBalances";
import {
  AccountTileBase,
  type IconGradientOptions,
  gradientFromColor,
} from "./AccountTileBase";
import { AccountTileIcon } from "./AccountTileIcon";
import { color as identiconColor } from "../Identicon";

export { AccountTileBase, type IconGradientOptions, gradientFromColor };

export const LabelAndAddress = ({ label, pkh }: { label: string | null; pkh: string }) => (
  <div className="m-4" data-testid="account-identifier">
    {label && <h2 className="text-base font-semibold">{label}</h2>}
    <div className="flex items-center">
      <p className="text-sm" color="text.dark" data-testid="short-address">
        {formatPkh(pkh)}
      </p>
    </div>
  </div>
);

const accountIconGradientColor = (account: Account) => {
  switch (account.type) {
    case "mnemonic":
    case "secret_key":
      return identiconColor(account.address.pkh);
    case "ledger":
    case "multisig":
      return "var(--color-gray-450)";
  }
};

export const accountIconGradient = ({
  account,
  ...options
}: { account: Account } & IconGradientOptions) =>
  gradientFromColor(accountIconGradientColor(account), options);

export const contactIconGradient = ({
  pkh,
  ...options
}: { pkh: string } & IconGradientOptions) => gradientFromColor(identiconColor(pkh), options);

export const AccountTile = memo(function AccountTile({
  account,
  isSelected,
  onSelect,
}: {
  account: Account;
  isSelected?: boolean;
  onSelect?: (account: Account) => void;
}) {
  const pkh = account.address.pkh;
  const addressKind = useAddressKind(account.address);

  return (
    <div
      className="
        z-2 flex cursor-pointer items-center gap-3 rounded-lg border
        border-solid px-4 py-3 outline-0 -outline-offset-2 outline-green/60
        hover:outline-1
        motion-safe:hover:transition-[outline-color,outline-width]
        motion-safe:hover:duration-150
      "
      data-testid="account-tile-container"
      onClick={() => onSelect?.(account)}
      style={{
        background: accountIconGradient({
          left: "-10px",
          top: "-10px",
          account,
          radius: "100px",
        }),
        borderColor: isSelected ? "var(--color-orange-light)" : "var(--color-gray-900)",
      }}
    >
      <AccountTileIcon account={account} size="lg" />
      <div
        className="flex flex-1 items-center justify-between gap-3 min-inline-0"
        data-testid={`account-tile-${pkh}` + (isSelected ? "-selected" : "")}
      >
        <div className="min-inline-0" data-testid="account-identifier">
          {addressKind.label && (
            <h2 className="truncate text-sm font-semibold">{addressKind.label}</h2>
          )}
          <p className="truncate font-mono text-xs text-gray-450" data-testid="short-address">
            {formatPkh(pkh)}
          </p>
        </div>
        <AccountTileBalances pkh={pkh} />
      </div>
    </div>
  );
});
