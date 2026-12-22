import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  type NFTBalance,
  isNativeMultisigAccount,
  isPendingTzaAccount,
} from "@amami/core";
import { useHasPendingMultisigOperations, useHasUnstakeRequests } from "@amami/state";
import { Tabs } from "@amami/components";

import { ApproversTab } from "./ApproversTab";
import { EarnTab } from "./EarnTab";
import { NftsTab } from "./NftsTab";
import { OperationsTab } from "./OperationsTab";
import { PendingTab } from "./PendingTab";
import { TokensTab } from "./TokensTab";
import { RoundStatusDot } from "../../RoundStatusDot";
import { SmallTab } from "../../SmallTab";
import { PendingTzaInitialization } from "../../StatefulAccounts/PendingTzaInitialization";
import { useNativeMultisigNeedsProof } from "../../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { getNativeMultisigSetupStatus } from "../../SendFlow/Multisig/Wizard/nativeMultisigSetup";

/**
 * Component that displays account assets in the account drawer
 *
 * Each tab owns its data subscription so an operations poll does not
 * re-render the NFTs, tokens or earn tabs.
 */
export const ASSETS_PANEL_TABS = ["pending", "operations", "nfts", "tokens", "earn"] as const;

export type AssetsPanelTab = (typeof ASSETS_PANEL_TABS)[number];

export const isAssetsPanelTab = (value: string | null): value is AssetsPanelTab =>
  ASSETS_PANEL_TABS.includes(value as AssetsPanelTab);

export const AssetsPanel = ({
  tokens,
  nfts,
  account,
  initialTab,
  onCloseDrawer,
}: {
  tokens?: Array<FA12TokenBalance | FA2TokenBalance>;
  nfts?: NFTBalance[];
  account: Account;
  initialTab?: AssetsPanelTab;
  onCloseDrawer?: () => void;
}) => {
  const isPending = isPendingTzaAccount(account);
  const hasPendingMultisigOperations = useHasPendingMultisigOperations(account);
  const hasPendingUnstakeRequests = useHasUnstakeRequests(account.address.pkh);
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const nativeSetupStatus = isNativeMultisigAccount(account)
    ? getNativeMultisigSetupStatus(account)
    : undefined;
  const hasActiveSetup = isNativeMultisigAccount(account) && !!account.setup;
  const showSetupPrompt = !!nativeSetupStatus && (hasActiveSetup || nativeNeedsProof);
  const showPendingTab =
    isPending ||
    hasPendingMultisigOperations ||
    hasPendingUnstakeRequests ||
    showSetupPrompt;
  const showApproversTab = !isPending && account.type === "multisig";

  return (
    <Tabs.Root
      className="mbs-14 flex flex-col inline-full"
      data-testid="asset-panel"
      defaultValue={
        isPending ? "pending" : initialTab ?? (showPendingTab ? "pending" : "operations")
      }
      key={`${account.address.pkh}:${initialTab ?? "default"}:${showPendingTab ? "pending" : "default"}`}
    >
      <Tabs.List data-testid="asset-panel-tablist">
        <div className="flex flex-1 justify-between">
          {showPendingTab && (
            <SmallTab data-testid="account-card-pending-tab" value="pending">
              <RoundStatusDot className="bg-orange-light" />
              <p>Pending</p>
            </SmallTab>
          )}
          {!isPending && (
            <>
              <SmallTab data-testid="account-card-operations-tab" value="operations">
                Operations
              </SmallTab>
              <SmallTab data-testid="account-card-nfts-tab" value="nfts">
                NFTs
              </SmallTab>
              <SmallTab data-testid="account-card-tokens-tab" value="tokens">
                Tokens
              </SmallTab>
              <SmallTab data-testid="account-card-earn-tab" value="earn">
                Earn
              </SmallTab>
            </>
          )}
          {showApproversTab && (
            <SmallTab data-testid="account-card-approvers-tab" value="approvers">
              Approvers
            </SmallTab>
          )}
        </div>
      </Tabs.List>
      <Tabs.ContentGroup className="block-full">
        {showPendingTab && (
          <Tabs.Content
            className="overflow-x-hidden px-0 pbs-6 pbe-15 block-full"

            data-testid="account-card-pending-tab-panel"
            value="pending"
          >
            {isPending ? (
              <PendingTzaInitialization
                account={account}
                onClose={onCloseDrawer}
              />
            ) : (
              <PendingTab
                account={account}
                hasPendingMultisigOperations={hasPendingMultisigOperations}
                hasPendingUnstakeRequests={hasPendingUnstakeRequests}
                showSetupPrompt={showSetupPrompt}
              />
            )}
          </Tabs.Content>
        )}

        {!isPending && (
          <>
            <Tabs.Content
              className="overflow-x-hidden px-0 pbs-6 pbe-15 block-full"

              data-testid="account-card-operations-tab-panel"
              value="operations"
            >
              <OperationsTab account={account} />
            </Tabs.Content>

            <Tabs.Content
              className="overflow-x-hidden px-0 pbs-6 pbe-0 block-full"

              data-testid="account-card-nfts-tab-panel"
              value="nfts"
            >
              <NftsTab account={account} nfts={nfts} />
            </Tabs.Content>

            <Tabs.Content
              className="overflow-x-hidden px-0 pbs-6 block-full"

              data-testid="account-card-tokens-tab-panel"
              value="tokens"
            >
              <TokensTab account={account} tokens={tokens} />
            </Tabs.Content>

            <Tabs.Content
              className="overflow-x-hidden px-0 pbs-6"

              data-testid="account-card-earn-tab-panel"
              value="earn"
            >
              <EarnTab account={account} />
            </Tabs.Content>

            {showApproversTab && (
              <Tabs.Content
                className="overflow-x-hidden px-0 pbs-6"

                data-testid="account-card-approvers-tab-panel"
                value="approvers"
              >
                <ApproversTab signers={account.signers} threshold={account.threshold} />
              </Tabs.Content>
            )}
          </>
        )}
      </Tabs.ContentGroup>
    </Tabs.Root>
  );
};
