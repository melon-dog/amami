import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  type NFTBalance,
  isNativeMultisigAccount,
} from "@amami/core";
import {
  useHasPendingMultisigOperations,
  useHasUnstakeRequests,
  usePendingTzaPkhSet,
} from "@amami/state";
import { Tabs } from "@amami/components";

import { ActionsTab } from "./ActionsTab";
import { ApproversTab } from "./ApproversTab";
import { EarnTab } from "./EarnTab";
import { NftsTab } from "./NftsTab";
import { OperationsTab } from "./OperationsTab";
import { TokensTab } from "./TokensTab";
import { RoundStatusDot } from "../../RoundStatusDot";
import { SmallTab } from "../../SmallTab";
import { PendingTzaInitialization } from "../../StatefulAccounts/PendingTzaInitialization";
import { useUpgradeState } from "../../StatefulAccounts/useUpgradeState";
import { useNativeMultisigNeedsProof } from "../../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { getNativeMultisigSetupStatus } from "../../SendFlow/Multisig/Wizard/nativeMultisigSetup";

/**
 * Component that displays account assets in the account drawer
 *
 * Each tab owns its data subscription so an operations poll does not
 * re-render the NFTs, tokens or earn tabs.
 */
export const ASSETS_PANEL_TABS = ["actions", "operations", "nfts", "tokens", "earn"] as const;

export type AssetsPanelTab = (typeof ASSETS_PANEL_TABS)[number];

export const isAssetsPanelTab = (value: string | null): value is AssetsPanelTab =>
  ASSETS_PANEL_TABS.includes(value as AssetsPanelTab);

/** Accepts the old `pending` tab value so existing links keep working. */
export const parseAssetsPanelTab = (
  value: string | null
): AssetsPanelTab | undefined => {
  if (value === "pending") {
    return "actions";
  }
  return isAssetsPanelTab(value) ? value : undefined;
};

export const AssetsPanel = ({
  tokens,
  nfts,
  account,
  initialTab,
  isKeyringCheckPending = false,
}: {
  tokens?: Array<FA12TokenBalance | FA2TokenBalance>;
  nfts?: NFTBalance[];
  account: Account;
  initialTab?: AssetsPanelTab;
  isKeyringCheckPending?: boolean;
}) => {
  const pendingTzaPkhs = usePendingTzaPkhSet();
  const isPendingTza = pendingTzaPkhs.has(account.address.pkh);
  const upgradeState = useUpgradeState(account, isKeyringCheckPending);
  const hasPendingMultisigOperations = useHasPendingMultisigOperations(account);
  const hasPendingUnstakeRequests = useHasUnstakeRequests(account.address.pkh);
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const nativeSetupStatus = isNativeMultisigAccount(account)
    ? getNativeMultisigSetupStatus(account)
    : undefined;
  const hasActiveSetup = isNativeMultisigAccount(account) && !!account.setup;
  const showSetupPrompt = !!nativeSetupStatus && (hasActiveSetup || nativeNeedsProof);
  const showActionsTab =
    isPendingTza ||
    !!upgradeState ||
    hasPendingMultisigOperations ||
    hasPendingUnstakeRequests ||
    showSetupPrompt;
  const showApproversTab = account.type === "multisig";

  return (
    <Tabs.Root
      className="mbs-14 flex flex-col inline-full"
      data-testid="asset-panel"
      defaultValue={
        isPendingTza ? "actions" : initialTab ?? (showActionsTab ? "actions" : "operations")
      }
      key={`${account.address.pkh}:${initialTab ?? "default"}:${showActionsTab ? "actions" : "default"}`}
    >
      <Tabs.List data-testid="asset-panel-tablist">
        <div className="flex flex-1 justify-between">
          {showActionsTab && (
            <SmallTab data-testid="account-card-actions-tab" value="actions">
              <RoundStatusDot className="bg-warning-light" />
              <p>Actions</p>
            </SmallTab>
          )}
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
          {showApproversTab && (
            <SmallTab data-testid="account-card-approvers-tab" value="approvers">
              Approvers
            </SmallTab>
          )}
        </div>
      </Tabs.List>
      <Tabs.ContentGroup className="block-full">
        {showActionsTab && (
          <Tabs.Content
            className="overflow-x-hidden px-0 pbs-6 pbe-15 block-full"

            data-testid="account-card-actions-tab-panel"
            value="actions"
          >
            {isPendingTza ? (
              <PendingTzaInitialization account={account} />
            ) : (
              <ActionsTab
                account={account}
                upgradeState={upgradeState}
                hasPendingMultisigOperations={hasPendingMultisigOperations}
                hasPendingUnstakeRequests={hasPendingUnstakeRequests}
                showSetupPrompt={showSetupPrompt}
              />
            )}
          </Tabs.Content>
        )}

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
      </Tabs.ContentGroup>
    </Tabs.Root>
  );
};
