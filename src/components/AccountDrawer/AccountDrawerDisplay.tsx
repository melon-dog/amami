import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  type NFTBalance,
} from "@amami/core";
import {
  useAccountBalance,
  useIsAssetsInitialized,
  usePendingTzaPkhSet,
  useSelectedNetwork,
  useShowDollarAmounts,
  useSyncAccountKeyringOnMount,
  useTezToDollar,
} from "@amami/state";
import { mutezToTez } from "@amami/tezos";

import { type ReactElement, useEffect, useMemo } from "react";

import { AssetsPanel, type AssetsPanelTab } from "./AssetsPanel/AssetsPanel";
import { RenameRemoveMenuSwitch } from "./RenameRemoveMenuSwitch";
import { IncomingArrow, OutgoingArrow } from "../../assets/icons";
import { AccountTileIcon } from "../AccountTile/AccountTileIcon";
import { CloseDrawerButton } from "../CloseDrawerButton";
import { CopyableAddress } from "../CopyableText";
import { useTzaBalance } from "../StatefulAccounts/useTzaBalance";
import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { TezRecapDisplay } from "../TezRecapDisplay";
import {
  readCachedAccountAmounts,
  writeCachedAccountAmounts,
} from "../../utils/cached-account-amounts";

type Props = {
  onSend: () => void;
  onReceive?: () => void;
  onCloseDrawer?: () => void;
  tokens?: Array<FA12TokenBalance | FA2TokenBalance>;
  nfts?: NFTBalance[];
  account: Account;
  initialAssetsTab?: AssetsPanelTab;
};

const ActionButton = ({
  icon,
  label,
  onClick,
  disabled = false,
  hint,
  compact = false,
  testId = "account-drawer-cta-button",
}: {
  label: string;
  icon: ReactElement;
  onClick: () => void;
  disabled?: boolean;
  hint?: string;
  compact?: boolean;
  testId?: string;
}) => (
  <button
    className={`
      group flex items-center justify-center gap-2 rounded-lg text-text
      transition-colors min-inline-0
      hover:text-primary
      focus-visible:outline-2 focus-visible:outline-offset-2
      focus-visible:outline-primary
      disabled:pointer-events-none disabled:opacity-50
      ${compact ? "shrink-0 px-2 py-1" : "flex-1 px-1 py-2"}
    `}
    data-testid={testId}
    disabled={disabled}
    onClick={onClick}
    title={disabled ? hint : undefined}
    type="button"
  >
    <span className="
      shrink-0 text-text-muted transition-colors
      group-hover:text-primary
    ">
      {icon}
    </span>
    <span className="text-xs font-medium">{label}</span>
  </button>
);

export const AccountDrawerDisplay = ({
  onSend,
  onReceive = () => { },
  onCloseDrawer,
  tokens,
  nfts,
  account,
  initialAssetsTab,
}: Props) => {
  const pendingTzaPkhs = usePendingTzaPkhSet();
  const isPending = pendingTzaPkhs.has(account.address.pkh);
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const { run: runNativeMultisigAction } = useNativeMultisigRevealGuard();
  const pkh = account.address.pkh;
  const balance = useAccountBalance(pkh);
  const isInitialized = useIsAssetsInitialized();
  const network = useSelectedNetwork();
  const implicitAccount = account.type === "multisig" ? undefined : account;
  const isKeyringCheckPending = useSyncAccountKeyringOnMount(
    implicitAccount,
    network
  );
  // Pending tza accounts are not polled with the regular assets.
  const pendingBalance = useTzaBalance(isPending ? pkh : undefined, network);
  const tezToDollar = useTezToDollar();
  const showDollarAmounts = useShowDollarAmounts();

  const cached = useMemo(
    () => readCachedAccountAmounts(network.name, pkh),
    [network.name, pkh]
  );

  // While the assets load, show the last known balance; once loaded, an
  // unrevealed or empty account shows 0 instead of hiding the balance.
  const displayBalance = isPending
    ? pendingBalance.balance
    : balance ?? (isInitialized ? 0 : cached.balance !== undefined ? Number(cached.balance) : undefined);
  const dollarBalance =
    displayBalance === undefined ? undefined : tezToDollar(mutezToTez(displayBalance).toFixed());

  useEffect(() => {
    if (!isPending && isInitialized && balance !== undefined) {
      writeCachedAccountAmounts(network.name, pkh, { balance: balance.toString() });
    }
  }, [balance, isInitialized, isPending, network.name, pkh]);

  return (
    <div
      className="z-2 flex flex-col pe-7.5 block-full"
      data-testid={`account-card-${account.address.pkh}`}
    >
      <div
        className="flex items-stretch gap-3 inline-full"
        data-testid="account-drawer-header"
      >
        <div
          className="relative shrink-0 inline-18 min-block-18"
          data-testid="account-drawer-avatar"
        >
          <AccountTileIcon account={account} size="xl" stretch />
        </div>
        <div
          className="flex flex-1 flex-col justify-center gap-y-1 min-inline-0"
          data-testid="account-drawer-header-info"
        >
          <div className="flex items-center gap-2">
            <h2 className="flex-1 truncate text-base font-semibold min-inline-0">
              {account.label}
            </h2>
            <RenameRemoveMenuSwitch
              account={account}
              isKeyringCheckPending={isKeyringCheckPending}
              isPending={isPending}
              onCloseDrawer={onCloseDrawer}
            />
            {onCloseDrawer && <CloseDrawerButton onClose={onCloseDrawer} />}
          </div>
          <div className="min-inline-0">
            <CopyableAddress
              copyIconSize={16}
              formatAddress={false}
              pkh={account.address.pkh}
              textClassName="font-mono"
              truncateLength={21}
            />
          </div>
          <div className="flex items-center gap-2 min-inline-0">
            {displayBalance !== undefined && (
              <TezRecapDisplay
                balance={displayBalance}
                compact
                dollarBalance={showDollarAmounts ? dollarBalance : undefined}
              />
            )}
            <div className="ms-auto flex shrink-0 items-center gap-1">
              <ActionButton
                compact
                disabled={isPending || nativeNeedsProof}
                hint={
                  isPending
                    ? "Initialize this account before sending."
                    : NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT
                }
                icon={<OutgoingArrow className="block-5 inline-5" stroke="currentColor" />}
                label="Send"
                onClick={() => void runNativeMultisigAction(account, onSend)}
              />
              <ActionButton
                compact
                icon={<IncomingArrow className="block-5 inline-5" stroke="currentColor" />}
                label="Receive"
                onClick={onReceive}
              />
            </div>
          </div>
        </div>
      </div>

      {nativeNeedsProof && (
        <p
          className="mbs-2 text-xs text-warning-light"
          data-testid="native-multisig-setup-blocked-hint"
        >
          {NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
        </p>
      )}
      <AssetsPanel
        account={account}
        initialTab={initialAssetsTab}
        isKeyringCheckPending={isKeyringCheckPending}
        nfts={nfts}
        tokens={tokens}
      />
    </div>
  );
};
