import { Separator, useAddressKind } from "@amami/components";
import { type Account, type NFTBalance, fullId, sortedByLastUpdate } from "@amami/core";
import { useAccountNfts } from "@amami/state";
import { formatPkh } from "@amami/tezos";

import { type ComponentProps, type ReactNode, memo, useState } from "react";
import { Link } from "react-router";

import { AccountTileBalances } from "./AccountTileBalances";
import { AccountTileIcon } from "./AccountTileIcon";
import { AccountTileNFT } from "./AccountTileNFT";
import { getNFTThumbnailUrls } from "./nftThumbnail";
import { color as identiconColor } from "../Identicon";

export const AccountTileBase = ({
  icon,
  leftElement,
  rightElement,
  className,
  ...flexProps
}: {
  icon: ReactNode;
  leftElement: ReactNode;
  rightElement: ReactNode;
} & ComponentProps<"div">) => (
  <div
    data-testid="account-tile-base"
    {...flexProps}
    className={`
      mbe-4 flex items-center rounded-2xl border border-gray-800 p-4 block-22.5
      ${className ?? ""}
    `}
  >
    {icon}
    <div className="flex flex-1 items-center justify-between">
      {leftElement}
      {rightElement}
    </div>
  </div>
);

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

const MAX_PREVIEW_NFTS = 6;

const accountIconGradientColor = (account: Account) => {
  switch (account.type) {
    case "mnemonic":
    case "secret_key":
      return identiconColor(account.address.pkh);
    case "ledger":
    case "multisig":
      return "var(--color-gray-450)";
    case "social":
      switch (account.idp) {
        case "facebook":
          return "#1977F2";
        case "google":
        case "reddit":
          return "#EA4335";
        case "email":
        case "twitter":
          return "var(--color-gray-450)";
        case "apple":
          throw new Error("Apple auth is not supported yet");
      }
  }
};

type IconGradientOptions = {
  radius: string;
  left?: string;
  top?: string;
  mainBackgroundColor?: string;
  opacity?: string;
};

const gradientFromColor = (
  color: string,
  {
    radius,
    left = "0px",
    top = "0px",
    mainBackgroundColor = "var(--color-gray-900)",
    opacity = "60", // hex value string
  }: IconGradientOptions
) => {
  const colorWithAlpha = color.startsWith("var(")
    ? `color-mix(in srgb, ${color} ${((parseInt(opacity, 16) / 255) * 100).toFixed(2)}%, transparent)`
    : `${color}${opacity}`;

  return `radial-gradient(circle farthest-side at ${left} ${top}, ${colorWithAlpha} 0%, ${colorWithAlpha} ${parseInt(radius) / 4
    }px, transparent ${radius}), ${mainBackgroundColor}`;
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
  const nfts = sortedByLastUpdate(useAccountNfts(pkh));
  const [hiddenNFTs, setHiddenNFTs] = useState<string[]>([]);

  const previewableNFTs = nfts.filter(nft => getNFTThumbnailUrls(nft) !== null);
  const previewNFTs = previewableNFTs
    .slice(0, MAX_PREVIEW_NFTS)
    .filter(nft => !hiddenNFTs.includes(fullId(nft)));
  const hasMoreNFTs = nfts.length > MAX_PREVIEW_NFTS;

  const hideNFT = (nft: NFTBalance) => {
    const nftId = fullId(nft);
    setHiddenNFTs(hidden => (hidden.includes(nftId) ? hidden : [...hidden, nftId]));
  };

  return (
    <div
      className="
        z-2 cursor-pointer rounded-lg border border-solid px-5.25
        -outline-offset-2 outline-green/60
        hover:outline-1
      "
      data-testid="account-tile-container"
      onClick={() => onSelect?.(account)}
      style={{
        background: accountIconGradient({
          left: "-10px",
          top: "-10px",
          account,
          radius: previewNFTs.length > 0 ? "120px" : "100px",
        }),
        borderColor: isSelected ? "var(--color-orange-light)" : "var(--color-gray-900)",
      }}
    >
      <AccountTileBase
        className="mbe-0! border-0! p-0!"
        data-testid={`account-tile-${pkh}` + (isSelected ? "-selected" : "")}
        icon={<AccountTileIcon account={account} size="lg" />}
        leftElement={<LabelAndAddress label={addressKind.label} pkh={pkh} />}
        rightElement={<AccountTileBalances pkh={pkh} />}
      />
      {previewNFTs.length > 0 && (
        <div className="flex flex-col" data-testid="nfts-list">
          <Separator />
          <div className="my-5.25 flex gap-1">
            {previewNFTs.map(nft => (
              <AccountTileNFT
                key={fullId(nft)}
                nft={nft}
                owner={pkh}
                onUnavailable={() => hideNFT(nft)}
              />
            ))}
            {hasMoreNFTs && (
              <Link data-testid="show-more-nfts-link" to={`/nfts?accounts=${pkh}`}>
                <div className="rounded-sm bg-gray-600 block-8">
                  <p className="text-center font-bold text-gray-450 inline-8">...</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
