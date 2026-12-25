import { Separator, Skeleton, Tooltip, useAddressKind } from "@amami/components";
import {
  type Account,
  type NFTBalance,
  fullId,
  isNativeMultisigAccount,
  sortedByLastUpdate,
} from "@amami/core";
import { useAccountNfts, useIsAssetsInitialized, usePendingMultisigOperationCount, usePendingTzaPkhSet, useSelectedNetwork } from "@amami/state";

import { memo, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

import { AccountTileBalances } from "./AccountTileBalances";
import { AccountTileBase, type IconGradientOptions, gradientFromColor } from "./AccountTileBase";
import { AccountTileIcon } from "./AccountTileIcon";
import { AccountTileNFT } from "./AccountTileNFT";
import { hasInsecureSigningKey } from "../StatefulAccounts/upgradeEligibility";
import { hasNFTPreviewMedia } from "./nftThumbnail";
import { Identicon, color as identiconColor } from "../Identicon";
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
  // Counterfactual addresses are not polled for NFTs.
  const nfts = sortedByLastUpdate(useAccountNfts(isPending ? "" : pkh));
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
  const previewCount =
    previewNFTs.length > 0 ? previewNFTs.length : isInitialized ? 0 : cachedPreviewCount;

  useEffect(() => {
    if (isInitialized) {
      writeCachedNftPreviewCount(network.name, pkh, previewNFTs.length);
    }
  }, [isInitialized, network.name, pkh, previewNFTs.length]);

  const hideNFT = (nft: NFTBalance) => {
    const nftId = fullId(nft);
    setHiddenNFTs(hidden => (hidden.includes(nftId) ? hidden : [...hidden, nftId]));
  };

  return (
    <div
      className="
        relative z-2 flex cursor-pointer flex-col overflow-hidden rounded-lg
        bg-card/90 p-4 shadow-xs outline-0 -outline-offset-1 outline-primary/50
        hover:bg-card/95 hover:outline-1
      "
      data-testid="account-tile-container"
      onClick={() => onSelect?.(account)}
      style={{
        borderColor: isSelected ? "var(--color-selected-light)" : "var(--color-card)",
      }}
    >
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute inset-s-0 inset-bs-0 z-0 overflow-hidden
          rounded-lg block-32 inline-32
        "
        style={{
          filter: "blur(20px)",
          maskImage: "radial-gradient(circle at 0% 0%, black 0%, transparent 70%)",
          opacity: 0.4,
        }}
      >
        <Identicon address={account.address} identiconSize={96} stretch />
      </div>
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
                <Tooltip content="This post-quantum account is not initialized on-chain yet. Fund it and initialize it before it can send operations.">
                  <span
                    className="
                      shrink-0 rounded-md bg-warning/15 px-1.5 py-0.5 font-mono
                      text-xs text-warning-light
                    "
                    data-testid="pending-tza-badge"
                    tabIndex={0}
                  >
                    Needs initialization
                  </span>
                </Tooltip>
              )}
              {showInsecureSigningKeyBadge && (
                <Tooltip content="This account signs with a classic key that is not post-quantum. Upgrade it to rotate the signing key.">
                  <span
                    className="
                      shrink-0 animate-pulse rounded-md bg-warning/15 px-1.5
                      py-0.5 font-mono text-xs text-warning-light
                    "
                    data-testid="insecure-signing-key-badge"
                    tabIndex={0}
                  >
                    Insecure signing key
                  </span>
                </Tooltip>
              )}
              {pendingMultisigOperations > 0 && (
                <Tooltip content="Multisig operations waiting for approvals before they can be executed.">
                  <span
                    className="
                      shrink-0 rounded-md bg-warning/15 px-1.5 py-0.5 font-mono
                      text-xs text-warning-light
                    "
                    data-testid="pending-multisig-badge"
                    tabIndex={0}
                  >
                    {pendingMultisigOperations} awaiting approval
                  </span>
                </Tooltip>
              )}
              {nativeSetupStatus && (
                <Tooltip
                  content={getNativeMultisigSetupStatusDescription(nativeSetupStatus)}
                >
                  <span
                    className="
                      shrink-0 rounded-md bg-warning/15 px-1.5 py-0.5 font-mono
                      text-xs text-warning-light
                    "
                    data-testid="native-multisig-setup-badge"
                    tabIndex={0}
                  >
                    {getNativeMultisigSetupStatusLabel(nativeSetupStatus)}
                  </span>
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
                  rounded-sm border border-transparent bg-border-strong block-8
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
