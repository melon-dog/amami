import { Capsule, Separator, Skeleton, Tooltip, useAddressKind } from "@amami/components";
import {
  type Account,
  type NFTBalance,
  fullId,
  isNativeMultisigAccount,
  sortedByLastUpdate,
} from "@amami/core";
import { useAccountNfts, useHiddenSections, useIsAssetsInitialized, usePendingMultisigOperationCount, usePendingTzaPkhSet, useSelectedNetwork } from "@amami/state";

import { memo, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

import { AccountTileBalances } from "./AccountTileBalances";
import { AccountTileBase, type IconGradientOptions, gradientFromColor } from "./AccountTileBase";
import { AccountTileIcon } from "./AccountTileIcon";
import { AccountTileNFT } from "./AccountTileNFT";
import { hasInsecureSigningKey } from "../StatefulAccounts/upgradeEligibility";
import { hasNFTPreviewMedia } from "./nftThumbnail";
import { BlurredIdenticon } from "../BlurredIdenticon";
import { color as identiconColor } from "../Identicon";
import {
  getNativeMultisigSetupStatus,
  getNativeMultisigSetupStatusDescription,
  getNativeMultisigSetupStatusLabel,
} from "../SendFlow/Multisig/Wizard/nativeMultisigSetup";
import {
  readCachedNftPreviewCount,
  writeCachedNftPreviewCount,
} from "../../utils/cached-nft-preview-counts";

export { AccountTileBase, type IconGradientOptions, gradientFromColor };

const MAX_PREVIEW_NFTS = 6;

const accountIconGradientColor = (account: Account) => identiconColor(account.address.pkh);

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
  isKeyringCheckPending = false,
  isSelected,
  onSelect,
}: {
  account: Account;
  isKeyringCheckPending?: boolean;
  isSelected?: boolean;
  onSelect?: (account: Account) => void;
}) {
  const pkh = account.address.pkh;
  const isPending = usePendingTzaPkhSet().has(pkh);
  const addressKind = useAddressKind(account.address);
  const hiddenSections = useHiddenSections();
  const nftsSectionHidden = hiddenSections.includes("/nfts");
  // Counterfactual addresses are not polled for NFTs.
  const nfts = sortedByLastUpdate(useAccountNfts(isPending ? undefined : pkh));
  const network = useSelectedNetwork();
  const isInitialized = useIsAssetsInitialized();
  const pendingMultisigOperations = usePendingMultisigOperationCount(account);
  const nativeSetupStatus = isNativeMultisigAccount(account)
    ? getNativeMultisigSetupStatus(account)
    : undefined;
  const [hiddenNFTs, setHiddenNFTs] = useState<string[]>([]);

  const previewableNFTs = nfts.filter(hasNFTPreviewMedia);
  const previewNFTs = previewableNFTs
    .slice(0, MAX_PREVIEW_NFTS)
    .filter(nft => !hiddenNFTs.includes(fullId(nft)));
  const hasMoreNFTs = nfts.length > MAX_PREVIEW_NFTS;
  const showInsecureSigningKeyBadge =
    account.type !== "multisig" &&
    !isKeyringCheckPending &&
    hasInsecureSigningKey(account);

  // While the NFTs load, keep the row height with the last known count.
  const cachedPreviewCount = useMemo(
    () => readCachedNftPreviewCount(network.name, pkh),
    [network.name, pkh]
  );
  const previewCount = nftsSectionHidden
    ? 0
    : previewNFTs.length > 0
      ? previewNFTs.length
      : isInitialized
        ? 0
        : cachedPreviewCount;

  useEffect(() => {
    if (isInitialized && !nftsSectionHidden) {
      writeCachedNftPreviewCount(
        network.name,
        pkh,
        previewNFTs.length +
        (hasMoreNFTs && previewNFTs.length > 0 ? 1 : 0)
      );
    }
  }, [isInitialized, network.name, pkh, previewNFTs.length, hasMoreNFTs, nftsSectionHidden]);

  const hideNFT = (nft: NFTBalance) => {
    const nftId = fullId(nft);
    setHiddenNFTs(hidden => (hidden.includes(nftId) ? hidden : [...hidden, nftId]));
  };

  const isInteractive = Boolean(onSelect);

  const selectAccount = () => onSelect?.(account);

  return (
    <div
      aria-pressed={isInteractive ? Boolean(isSelected) : undefined}
      className="
        relative z-2 flex cursor-pointer flex-col overflow-hidden rounded-lg
        bg-card p-4 shadow-xs outline-0 -outline-offset-1 outline-primary/50
        hover:outline-1
      "
      data-testid="account-tile-container"
      onClick={selectAccount}
      onKeyDown={
        isInteractive
          ? event => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              selectAccount();
            }
          }
          : undefined
      }
      role={isInteractive ? "button" : undefined}
      style={{
        borderColor: isSelected ? "var(--color-selected-light)" : "var(--color-card)",
      }}
      tabIndex={isInteractive ? 0 : undefined}
    >
      <BlurredIdenticon address={account.address} className="rounded-lg" />
      <div className="relative z-10 flex items-center gap-3 min-inline-0">
        <AccountTileIcon account={account} size="lg" />
        <div
          className="
            flex flex-1 items-center justify-between gap-3 min-inline-0
          "
          data-testid={`account-tile-${pkh}` + (isSelected ? "-selected" : "")}
        >
          <div className="min-inline-0" data-testid="account-identifier">
            <div className="flex items-center gap-2 min-inline-0">
              {addressKind.label && (
                <h2 className="truncate text-sm font-semibold">{addressKind.label}</h2>
              )}
              {isPending && (
                <Tooltip content="This stateful account is not initialized on-chain yet. Fund it and initialize it before it can send operations.">
                  <Capsule
                    className="
                      shrink-0 rounded-md bg-danger/15 px-1.5 py-0.5
                      text-danger-light
                    "
                    data-testid="pending-tza-badge"
                    role="note"
                    tabIndex={0}
                  >
                    Needs initialization
                  </Capsule>
                </Tooltip>
              )}
              {showInsecureSigningKeyBadge && (
                <Tooltip content="This account signs with a classic key that is not post-quantum. Upgrade it to rotate the signing key.">
                  <Capsule
                    className="
                      shrink-0 animate-pulse rounded-md bg-danger/15 px-1.5
                      py-0.5 text-danger-light
                    "
                    data-testid="insecure-signing-key-badge"
                    role="note"
                    tabIndex={0}
                  >
                    Insecure signing key
                  </Capsule>
                </Tooltip>
              )}
              {pendingMultisigOperations > 0 && (
                <Tooltip content="Multisig operations waiting for approvals before they can be executed.">
                  <Capsule
                    className="
                      shrink-0 rounded-md bg-danger/15 px-1.5 py-0.5
                      text-danger-light
                    "
                    data-testid="pending-multisig-badge"
                    role="note"
                    tabIndex={0}
                  >
                    {pendingMultisigOperations} awaiting approval
                  </Capsule>
                </Tooltip>
              )}
              {nativeSetupStatus && (
                <Tooltip
                  content={getNativeMultisigSetupStatusDescription(nativeSetupStatus)}
                >
                  <Capsule
                    className="
                      shrink-0 rounded-md bg-danger/15 px-1.5 py-0.5
                      text-danger-light
                    "
                    data-testid="native-multisig-setup-badge"
                    role="note"
                    tabIndex={0}
                  >
                    {getNativeMultisigSetupStatusLabel(nativeSetupStatus)}
                  </Capsule>
                </Tooltip>
              )}
            </div>
            <p className="font-mono text-xs break-all text-text-subtle" data-testid="account-address">
              {pkh}
            </p>
          </div>
          <AccountTileBalances pending={isPending} pkh={pkh} />
        </div>
      </div>
      {previewCount > 0 && (
        <div className="flex flex-col" data-testid="nfts-list">
          <Separator className="mbs-4" />
          <div className="mbs-4 flex gap-1">
            {previewNFTs.length > 0
              ? previewNFTs.map(nft => (
                <AccountTileNFT
                  key={fullId(nft)}
                  nft={nft}
                  owner={pkh}
                  onUnavailable={() => hideNFT(nft)}
                />
              ))
              : Array.from({ length: previewCount }, (_, index) => (
                <Skeleton className="rounded-sm block-8 inline-8" key={index} />
              ))}
            {hasMoreNFTs && (
              <Link
                data-testid="show-more-nfts-link"
                onClick={event => event.stopPropagation()}
                to={`/home/${pkh}?tab=nfts`}
              >
                <div className="
                  rounded-sm border border-transparent bg-surface-raised block-8
                  hover:border-primary/60
                  motion-safe:transition-opacity motion-safe:duration-150
                ">
                  <p className="text-center font-bold text-text-subtle inline-8">…</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
